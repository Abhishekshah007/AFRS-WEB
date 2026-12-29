import { config } from 'dotenv'

// On a developer PC, .env points at the production database and .env.local at the local
// one. The first file wins, so scripts use the local database there. The server has only .env.
config({ path: ['.env.local', '.env'] })
