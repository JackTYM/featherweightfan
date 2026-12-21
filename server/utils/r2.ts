import { AwsClient } from 'aws4fetch';
import type { H3Event } from 'h3';

export function useR2(event: H3Event) {
  const config = useRuntimeConfig(event);
  const client = new AwsClient({
    accessKeyId: config.r2AccessKeyId,
    secretAccessKey: config.r2SecretAccessKey,
    service: 's3',
    region: 'auto',
  });
  const objectUrl = (key: string) => `https://${config.r2AccountId}.r2.cloudflarestorage.com/${config.r2Bucket}/${key.split('/').map(encodeURIComponent).join('/')}`;
  return { client, objectUrl, publicUrl: (key: string) => `${config.public.r2PublicBaseUrl}/${key}` };
}
