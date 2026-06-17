export async function translateToTelugu(text) {
  if (!text?.trim()) return "";

  try {
    const res = await fetch(
      `https://translate.googleapis.com/translate_a/single?client=gtx&sl=en&tl=te&dt=t&q=${encodeURIComponent(text)}`
    );

    const data = await res.json();

    return data?.[0]?.map(x => x[0]).join("") || "";
  } catch (err) {
    console.error(err);
    return "";
  }
}