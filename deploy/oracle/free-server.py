#!/usr/bin/env python3
"""Keep asking Oracle for ONE Always Free A1 server, then stop.

Run by afrs-free-server.timer. Signs in as this server itself (instance
principal: a dynamic group plus a policy), so no API key is stored.
`--check` only reads: it never creates anything.
"""
import json, subprocess, sys, urllib.request
from pathlib import Path

# Always Free limits are 2 OCPU / 12 GB in total. Never raise these above that.
SHAPE, OCPUS, MEMORY_GB, NAME = 'VM.Standard.A1.Flex', 1, 6, 'afrs-free'
RESULT = Path('/var/lib/afrs-free-server/server.txt')
GONE = ('TERMINATED', 'TERMINATING')


def explain(status, code, message):
    """Turn an Oracle error into (kind, plain sentence)."""
    text = f'{code} {message}'.lower()
    if 'capacity' in text:
        return 'full', 'No free server available right now. Will try again.'
    if status == 429:
        return 'slow', 'Oracle asked us to slow down. Will try again.'
    if status in (401, 403, 404):
        return 'permission', 'WAITING FOR PERMISSION: the dynamic group or policy is missing (or a few minutes old).'
    if 'limitexceeded' in text or 'quota' in text:
        return 'limit', f'ACCOUNT LIMIT reached: {message}'
    return 'other', f'Oracle error {status} {code}: {message}'


def find_existing(instances):
    return next((i for i in instances if i.shape == SHAPE and i.lifecycle_state not in GONE), None)


def step(cloud, check=False):
    """One attempt. Returns (finished, sentence). Never launches if an A1 server exists."""
    server = find_existing(cloud.instances())
    if server:
        ip = cloud.public_ip(server)
        if not ip:
            return False, f'GOT IT: {server.display_name} is starting, waiting for its address.'
        return True, f'GOT IT: {server.display_name} is ready. Public IP: {ip}'
    plan = cloud.plan()
    if check:
        return False, f'Permissions OK, no free server yet. Would ask for {OCPUS} OCPU / {MEMORY_GB} GB with {plan}.'
    cloud.launch()
    return False, 'GOT IT: Oracle accepted the request, the server is being created.'


class Cloud:
    def __init__(self):
        import oci
        self.oci = oci
        request = urllib.request.Request(
            'http://169.254.169.254/opc/v2/instance/', headers={'Authorization': 'Bearer Oracle'})
        self.me = json.load(urllib.request.urlopen(request, timeout=10))
        signer = oci.auth.signers.InstancePrincipalsSecurityTokenSigner()
        options = {'signer': signer, 'retry_strategy': oci.retry.NoneRetryStrategy(), 'timeout': (10, 60)}
        self.compute = oci.core.ComputeClient({'region': signer.region}, **options)
        self.network = oci.core.VirtualNetworkClient({'region': signer.region}, **options)
        self.compartment = self.me['compartmentId']

    def all(self, call, *args, **kwargs):
        return self.oci.pagination.list_call_get_all_results(call, *args, **kwargs).data

    def instances(self):
        return self.all(self.compute.list_instances, self.compartment)

    def vnic(self, instance_id):
        links = self.all(self.compute.list_vnic_attachments, self.compartment, instance_id=instance_id)
        link = next((a for a in links if a.lifecycle_state == 'ATTACHED'), None)
        return self.network.get_vnic(link.vnic_id).data if link else None

    def public_ip(self, server):
        vnic = self.vnic(server.id)
        return vnic.public_ip if vnic else None

    def plan(self):
        images = self.compute.list_images(
            self.compartment, operating_system='Canonical Ubuntu', operating_system_version='24.04',
            shape=SHAPE, sort_by='TIMECREATED', sort_order='DESC').data
        self.image, self.subnet = images[0], self.vnic(self.me['id']).subnet_id
        return self.image.display_name

    def launch(self):
        m = self.oci.core.models
        self.compute.launch_instance(m.LaunchInstanceDetails(
            display_name=NAME, compartment_id=self.compartment,
            availability_domain=self.me['availabilityDomain'],
            shape=SHAPE, shape_config=m.LaunchInstanceShapeConfigDetails(ocpus=OCPUS, memory_in_gbs=MEMORY_GB),
            source_details=m.InstanceSourceViaImageDetails(image_id=self.image.id),
            create_vnic_details=m.CreateVnicDetails(subnet_id=self.subnet, assign_public_ip=True),
            metadata={'ssh_authorized_keys': self.me['metadata']['ssh_authorized_keys']}))


def main():
    check = '--check' in sys.argv
    import oci
    try:
        finished, sentence = step(Cloud(), check)
    except oci.exceptions.ServiceError as error:
        finished, sentence = False, explain(error.status, error.code, error.message)[1]
    print(sentence)
    if finished and not check:
        RESULT.parent.mkdir(parents=True, exist_ok=True)
        RESULT.write_text(sentence + '\n')
        subprocess.run(['systemctl', 'disable', '--now', 'afrs-free-server.timer'], check=True)


if __name__ == '__main__':
    main()
