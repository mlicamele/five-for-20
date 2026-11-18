import { createClient } from 'redis';
import dotenv from 'dotenv';

dotenv.config();

const redisUrl = process.env.REDIS_URL;

const client = createClient({
    url: redisUrl,
});

// eslint-disable-next-line no-console
client.on('error', (err) => console.log('Redis Client Error', err));

await client.connect();
// eslint-disable-next-line no-console
console.log('Redis connected successfully');

export default client;
