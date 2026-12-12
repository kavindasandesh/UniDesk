import { PutObjectCommand, S3Client } from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import { randomUUID } from "node:crypto";
import {
  ALLOWED_LOGO_MIME_TYPES,
  MAX_LOGO_BYTES,
} from "@unidesk/validation/vacancies";

export interface PresignedUploadResult {
  uploadUrl: string;
  objectKey: string;
}

export interface R2Presigner {
  createLogoUploadUrl(input: {
    filename: string;
    contentType: (typeof ALLOWED_LOGO_MIME_TYPES)[number];
    sizeBytes: number;
  }): Promise<PresignedUploadResult>;
}

function getR2Config() {
  const accountId = process.env.R2_ACCOUNT_ID;
  const accessKeyId = process.env.R2_ACCESS_KEY_ID;
  const secretAccessKey = process.env.R2_SECRET_ACCESS_KEY;
  const bucket = process.env.R2_BUCKET || "unidesk-dev";

  if (!accountId || !accessKeyId || !secretAccessKey) {
    throw new Error(
      "R2_ACCOUNT_ID, R2_ACCESS_KEY_ID, and R2_SECRET_ACCESS_KEY must be set.",
    );
  }

  return { accountId, accessKeyId, secretAccessKey, bucket };
}

function extensionForMime(
  mime: (typeof ALLOWED_LOGO_MIME_TYPES)[number],
): string {
  switch (mime) {
    case "image/png":
      return "png";
    case "image/jpeg":
      return "jpg";
    case "image/webp":
      return "webp";
  }
}

export const r2Presigner: R2Presigner = {
  async createLogoUploadUrl({ contentType, sizeBytes }) {
    if (sizeBytes <= 0 || sizeBytes > MAX_LOGO_BYTES) {
      throw new Error("Logo file size exceeds 1 MB limit.");
    }

    const { accountId, accessKeyId, secretAccessKey, bucket } = getR2Config();
    const client = new S3Client({
      region: "auto",
      endpoint: `https://${accountId}.r2.cloudflarestorage.com`,
      credentials: { accessKeyId, secretAccessKey },
    });

    const objectKey = `logos/${randomUUID()}.${extensionForMime(contentType)}`;
    const command = new PutObjectCommand({
      Bucket: bucket,
      Key: objectKey,
      ContentType: contentType,
      ContentLength: sizeBytes,
    });

    const uploadUrl = await getSignedUrl(client, command, { expiresIn: 120 });
    return { uploadUrl, objectKey };
  },
};
