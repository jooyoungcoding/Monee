function validDownloadUrl(value: string | undefined): string | undefined {
  if (!value) return;
  try { const url = new URL(value); return url.protocol === 'https:' ? url.href : undefined; } catch { return; }
}

export default function Download() {
  const android = validDownloadUrl(process.env.NEXT_PUBLIC_ANDROID_DOWNLOAD_URL);
  const ios = validDownloadUrl(process.env.NEXT_PUBLIC_IOS_DOWNLOAD_URL);
  return (
    <main className="mx-auto max-w-xl space-y-4 p-8">
      <h1 className="text-2xl font-semibold">Download</h1>
      <p>{android ? <a href={android} className="underline">Android</a> : 'Android — not yet available'}</p>
      <p>{ios ? <a href={ios} className="underline">iOS</a> : 'iOS — not yet available'}</p>
    </main>
  );
}
