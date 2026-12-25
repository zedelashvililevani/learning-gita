export async function shareEntry(image: string, url: string) {
  const { default: Share } = await import("react-native-share");
  await Share.open({
    title: "Share entry",
    type: "image/png",
    url: image,
    message: url,
    useInternalStorage: true,
    failOnCancel: false,
  });
}
