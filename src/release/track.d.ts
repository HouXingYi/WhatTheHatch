declare module "*.mp3" {
  // A target may stream looping tracks by path. Sample banks use Base64.
  const source: string;
  export default source;
}
