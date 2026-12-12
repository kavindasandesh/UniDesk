import { GetObjectCommand, S3Client } from "@aws-sdk/client-s3";
import { Buffer } from "node:buffer";
import { NextResponse, type NextRequest } from "next/server";
import { getAdminSession } from "@/lib/session";

export async function GET(request: NextRequest) {
  const session = await getAdminSession();
  if (!session) {
    return new NextResponse("Not Found", { status: 404 });
  }
  const key = request.nextUrl.searchParams.get("key");
  if (!key || !/^logos\/[0-9a-f-]+\.(png|jpg|webp)$/.test(key)) {
    return new NextResponse("Not Found", { status: 404 });
  }
  const accountId = process.env.R2_ACCOUNT_ID;
  const accessKeyId = process.env.R2_ACCESS_KEY_ID;
  const secretAccessKey = process.env.R2_SECRET_ACCESS_KEY;
  const bucket = process.env.R2_BUCKET || "unidesk-dev";
  if (!accountId || !accessKeyId || !secretAccessKey) {
    return new NextResponse("File storage unavailable", { status: 503 });
  }
  const client = new S3Client({
    region: "auto",
    endpoint: `https://${accountId}.r2.cloudflarestorage.com`,
    credentials: { accessKeyId, secretAccessKey },
  });
  const result = await client.send(
    new GetObjectCommand({ Bucket: bucket, Key: key }),
  );
  if (!result.Body) return new NextResponse("Not Found", { status: 404 });
  const bytes = await result.Body.transformToByteArray();
  return new NextResponse(Buffer.from(bytes), {
    headers: {
      "Content-Type":
        result.ContentType ||
        (key.endsWith(".png")
          ? "image/png"
          : key.endsWith(".jpg")
            ? "image/jpeg"
            : "image/webp"),
      "Cache-Control": "private, no-store",
    },
  });
}
