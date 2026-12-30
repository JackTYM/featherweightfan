export default defineEventHandler(async (event) => {
  const covers = await partCovers(event);
  setHeader(event, 'cache-control', 'public, max-age=300');
  return covers;
});
