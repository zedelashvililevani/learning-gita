export async function shareEntry(image: string, url: string) {
  const blob = await (await fetch(image)).blob();
  const file = new File([blob], "learning-gita.png", { type: "image/png" });
  const data = { files: [file], url };
  if (navigator.canShare?.(data)) {
    await navigator.share(data);
    return;
  }

  // Desktop browsers without file sharing can still save both parts.
  await navigator.clipboard.writeText(url);
  const download = document.createElement("a");
  download.href = image;
  download.download = file.name;
  download.click();
  window.alert("Entry image downloaded and link copied.");
}
