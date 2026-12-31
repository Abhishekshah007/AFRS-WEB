import * as migration_20260717_000000_drop_cloudinary_media_metadata from './20260717_000000_drop_cloudinary_media_metadata'
import * as migration_20260726_202731_add_about_certifications from './20260726_202731_add_about_certifications'
import * as migration_20260817_184500_service_help_cards from './20260817_184500_service_help_cards'
import * as migration_20260820_142708_add_member_type_to_scientists from './20260820_142708_add_member_type_to_scientists'
import * as migration_20260903_150000_add_testimonial_display_on from './20260903_150000_add_testimonial_display_on'
import * as migration_20260904_120000_submission_exports from './20260904_120000_submission_exports'
import * as migration_20260905_010000_event_custom_fields_and_responses from './20260905_010000_event_custom_fields_and_responses'
import * as migration_20260917_220000_service_overview_image from './20260917_220000_service_overview_image'
import * as migration_20260918_203000_registration_settings from './20260918_203000_registration_settings'
import * as migration_20260921_010000_gallery_placement_fields from './20260921_010000_gallery_placement_fields'
import * as migration_20261019_032600_course_request_only from './20261019_032600_course_request_only'
import * as migration_20261022_124800_home_popups from './20261022_124800_home_popups'
import * as migration_20261022_201500_founders from './20261022_201500_founders'
import * as migration_20261022_211200_programmes_catalog_event_filters from './20261022_211200_programmes_catalog_event_filters'
import * as migration_20261027_194046_client_feedback_tracking from './20261027_194046_client_feedback_tracking'
import * as migration_20261031_170407_20261031_afrs_afsl_payment from './20261031_170407_20261031_afrs_afsl_payment'
import * as migration_20261101_115458_add_afsl_payment_instructions from './20261101_115458_add_afsl_payment_instructions'
import * as migration_20261101_212051_split_education_programme_table from './20261101_212051_split_education_programme_table'
import * as migration_20261102_112900_add_afsl_registration_instructions from './20261102_112900_add_afsl_registration_instructions'
import * as migration_20261102_183000_add_education_fee_tiers from './20261102_183000_add_education_fee_tiers'
import * as migration_20261103_083653 from './20261103_083653'
import * as migration_20261103_083910 from './20261103_083910'
import * as migration_20261103_103548_founder_full_bio from './20261103_103548_founder_full_bio'
import * as migration_20261107_150000_event_schedule_status from './20261107_150000_event_schedule_status'
import * as migration_20261107_230000_registration_payment_method from './20261107_230000_registration_payment_method'
import * as migration_20261112_165200_event_registration_close_date from './20261112_165200_event_registration_close_date'
import * as migration_20261121_120000_media_is_private from './20261121_120000_media_is_private'
import * as migration_20261121_130000_cms_taxonomies from './20261121_130000_cms_taxonomies'
import * as migration_20261121_140000_leader_profiles_to_cms from './20261121_140000_leader_profiles_to_cms'
import * as migration_20261121_150000_cms_page_content from './20261121_150000_cms_page_content'
import * as migration_20261128_120000_registration_status_email from './20261128_120000_registration_status_email'
import * as migration_20261128_130000_exam_prep_pages from './20261128_130000_exam_prep_pages'
import * as migration_20261128_140000_gallery_albums from './20261128_140000_gallery_albums'
import * as migration_20261229_120000_inquiry_replies from './20261229_120000_inquiry_replies'

import * as migration_20261230_120000_payload_397_columns from './20261230_120000_payload_397_columns'
import * as migration_20261230_180000_archive_totals from './20261230_180000_archive_totals'
import * as migration_20261231_120000_page_photos from './20261231_120000_page_photos'
import * as migration_20261231_180000_service_banner_bw from './20261231_180000_service_banner_bw'

export const migrations = [
  {
    up: migration_20260717_000000_drop_cloudinary_media_metadata.up,
    down: migration_20260717_000000_drop_cloudinary_media_metadata.down,
    name: '20260717_000000_drop_cloudinary_media_metadata',
  },
  {
    up: migration_20260726_202731_add_about_certifications.up,
    down: migration_20260726_202731_add_about_certifications.down,
    name: '20260726_202731_add_about_certifications',
  },
  {
    up: migration_20260817_184500_service_help_cards.up,
    down: migration_20260817_184500_service_help_cards.down,
    name: '20260817_184500_service_help_cards',
  },
  {
    up: migration_20260820_142708_add_member_type_to_scientists.up,
    down: migration_20260820_142708_add_member_type_to_scientists.down,
    name: '20260820_142708_add_member_type_to_scientists',
  },
  {
    up: migration_20260903_150000_add_testimonial_display_on.up,
    down: migration_20260903_150000_add_testimonial_display_on.down,
    name: '20260903_150000_add_testimonial_display_on',
  },
  {
    up: migration_20260904_120000_submission_exports.up,
    down: migration_20260904_120000_submission_exports.down,
    name: '20260904_120000_submission_exports',
  },
  {
    up: migration_20260905_010000_event_custom_fields_and_responses.up,
    down: migration_20260905_010000_event_custom_fields_and_responses.down,
    name: '20260905_010000_event_custom_fields_and_responses',
  },
  {
    up: migration_20260917_220000_service_overview_image.up,
    down: migration_20260917_220000_service_overview_image.down,
    name: '20260917_220000_service_overview_image',
  },
  {
    up: migration_20260918_203000_registration_settings.up,
    down: migration_20260918_203000_registration_settings.down,
    name: '20260918_203000_registration_settings',
  },
  {
    up: migration_20260921_010000_gallery_placement_fields.up,
    down: migration_20260921_010000_gallery_placement_fields.down,
    name: '20260921_010000_gallery_placement_fields',
  },
  {
    up: migration_20261019_032600_course_request_only.up,
    down: migration_20261019_032600_course_request_only.down,
    name: '20261019_032600_course_request_only',
  },
  {
    up: migration_20261022_124800_home_popups.up,
    down: migration_20261022_124800_home_popups.down,
    name: '20261022_124800_home_popups',
  },
  {
    up: migration_20261022_201500_founders.up,
    down: migration_20261022_201500_founders.down,
    name: '20261022_201500_founders',
  },
  {
    up: migration_20261022_211200_programmes_catalog_event_filters.up,
    down: migration_20261022_211200_programmes_catalog_event_filters.down,
    name: '20261022_211200_programmes_catalog_event_filters',
  },
  {
    up: migration_20261027_194046_client_feedback_tracking.up,
    down: migration_20261027_194046_client_feedback_tracking.down,
    name: '20261027_194046_client_feedback_tracking',
  },
  {
    up: migration_20261031_170407_20261031_afrs_afsl_payment.up,
    down: migration_20261031_170407_20261031_afrs_afsl_payment.down,
    name: '20261031_170407_20261031_afrs_afsl_payment',
  },
  {
    up: migration_20261101_115458_add_afsl_payment_instructions.up,
    down: migration_20261101_115458_add_afsl_payment_instructions.down,
    name: '20261101_115458_add_afsl_payment_instructions',
  },
  {
    up: migration_20261101_212051_split_education_programme_table.up,
    down: migration_20261101_212051_split_education_programme_table.down,
    name: '20261101_212051_split_education_programme_table',
  },
  {
    up: migration_20261102_112900_add_afsl_registration_instructions.up,
    down: migration_20261102_112900_add_afsl_registration_instructions.down,
    name: '20261102_112900_add_afsl_registration_instructions',
  },
  {
    up: migration_20261102_183000_add_education_fee_tiers.up,
    down: migration_20261102_183000_add_education_fee_tiers.down,
    name: '20261102_183000_add_education_fee_tiers',
  },
  {
    up: migration_20261103_083653.up,
    down: migration_20261103_083653.down,
    name: '20261103_083653',
  },
  {
    up: migration_20261103_083910.up,
    down: migration_20261103_083910.down,
    name: '20261103_083910',
  },
  {
    up: migration_20261103_103548_founder_full_bio.up,
    down: migration_20261103_103548_founder_full_bio.down,
    name: '20261103_103548_founder_full_bio',
  },
  {
    up: migration_20261107_150000_event_schedule_status.up,
    down: migration_20261107_150000_event_schedule_status.down,
    name: '20261107_150000_event_schedule_status',
  },
  {
    up: migration_20261107_230000_registration_payment_method.up,
    down: migration_20261107_230000_registration_payment_method.down,
    name: '20261107_230000_registration_payment_method',
  },
  {
    up: migration_20261112_165200_event_registration_close_date.up,
    down: migration_20261112_165200_event_registration_close_date.down,
    name: '20261112_165200_event_registration_close_date',
  },
  {
    up: migration_20261121_120000_media_is_private.up,
    down: migration_20261121_120000_media_is_private.down,
    name: '20261121_120000_media_is_private',
  },
  {
    up: migration_20261121_130000_cms_taxonomies.up,
    down: migration_20261121_130000_cms_taxonomies.down,
    name: '20261121_130000_cms_taxonomies',
  },
  {
    up: migration_20261121_140000_leader_profiles_to_cms.up,
    down: migration_20261121_140000_leader_profiles_to_cms.down,
    name: '20261121_140000_leader_profiles_to_cms',
  },
  {
    up: migration_20261121_150000_cms_page_content.up,
    down: migration_20261121_150000_cms_page_content.down,
    name: '20261121_150000_cms_page_content',
  },
  {
    up: migration_20261128_120000_registration_status_email.up,
    down: migration_20261128_120000_registration_status_email.down,
    name: '20261128_120000_registration_status_email',
  },
  {
    up: migration_20261128_130000_exam_prep_pages.up,
    down: migration_20261128_130000_exam_prep_pages.down,
    name: '20261128_130000_exam_prep_pages',
  },
  {
    up: migration_20261128_140000_gallery_albums.up,
    down: migration_20261128_140000_gallery_albums.down,
    name: '20261128_140000_gallery_albums',
  },
  {
    up: migration_20261229_120000_inquiry_replies.up,
    down: migration_20261229_120000_inquiry_replies.down,
    name: '20261229_120000_inquiry_replies',
  },
  {
    up: migration_20261230_120000_payload_397_columns.up,
    down: migration_20261230_120000_payload_397_columns.down,
    name: '20261230_120000_payload_397_columns',
  },
  {
    up: migration_20261230_180000_archive_totals.up,
    down: migration_20261230_180000_archive_totals.down,
    name: '20261230_180000_archive_totals',
  },
  {
    up: migration_20261231_120000_page_photos.up,
    down: migration_20261231_120000_page_photos.down,
    name: '20261231_120000_page_photos',
  },
  {
    up: migration_20261231_180000_service_banner_bw.up,
    down: migration_20261231_180000_service_banner_bw.down,
    name: '20261231_180000_service_banner_bw',
  },
]
