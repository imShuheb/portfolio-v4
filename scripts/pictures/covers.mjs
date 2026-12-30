// What is on each project cover: screens (windows or phones) or a diagram, and the two background colours.
const at = (x, y, w) => `left:${x}px;top:${y}px;width:${w}px`;
export const covers = {
  docket: { glow: "#2447d8", deep: "#0f5f58", layers: [
    { win: "sources/docket-today.webp", at: at(80, 84, 1130) },
    { phone: "sources/docket-phone-week.webp", at: at(1130, 130, 306) }] },
  "private-storage": { glow: "#2166d6", deep: "#175a74", layers: [
    { win: "shots/private-storage/storage-insights.webp", at: at(470, 40, 960) },
    { win: "sources/private-storage-drive-grid.webp", at: at(80, 150, 1080) }] },
  shortli: { glow: "#2f62f0", deep: "#0f6b80", layers: [
    { win: "shots/shortli/analytics-dark.webp", dark: 1, at: at(440, 40, 1000) },
    { win: "sources/shortli-analytics.webp", at: at(70, 170, 960) }] },
  "b-hero": { glow: "#a3243b", deep: "#2b3f86", layers: [
    { phone: "shots/b-hero/requests.webp", at: at(210, 130, 316) },
    { phone: "sources/b-hero-dashboard.webp", at: at(974, 130, 316) },
    { phone: "shots/b-hero/map.webp", at: at(572, 52, 356) }] },
  archivemaster: { glow: "#1f6fb8", deep: "#1c3f63", layers: [
    { win: "shots/archivemaster/history.webp", at: at(430, 36, 990) },
    { win: "shots/archivemaster/organise-complete.webp", at: at(80, 196, 1060) }] },
  "unused-assets-finder": { glow: "#1d63a8", deep: "#2b3f74", layers: [
    { win: "shots/unused-assets-finder/panel-code-and-preview.webp", bare: 1, at: at(110, 90, 1280) }] },
  "event-ecosystem": { glow: "#4a3fc4", deep: "#14506e", layers: [
    { win: "sources/event-ecosystem-event-analytics.webp", at: at(90, 84, 1130) },
    { phone: "shots/event-ecosystem/phone-scanner.webp", at: at(1156, 140, 300) }] },
  apipulse: { glow: "#1c4fae", deep: "#3a2c5e", wire: "M190 190H1010V570H190", tiles: [
    ["SDK", "In your app", "Nodedotjs", "#7bd36a", 190, 190], ["Ingest", "Fastify", "Fastify", "#ffffff", 600, 190], ["RabbitMQ", "Queue", "Rabbitmq", "#ff8a3d", 1010, 190, 1],
    ["Worker", "Bulk index", "", "#ffb066", 1010, 570], ["OpenSearch", "Storage", "Opensearch", "#4fb3e8", 600, 570], ["Dashboard", "React", "React", "#61dafb", 190, 570]] },
  "counselling-platform": { glow: "#0f6b78", deep: "#26407f", wire: "M190 190H1010V570H190", tiles: [
    ["Students", "Mobile app", "", "#7bdc8c", 190, 190], ["API", "NestJS", "Nestjs", "#ff5c7f", 600, 190], ["Live chat", "Socket.IO", "Socketdotio", "#ffffff", 1010, 190, 1],
    ["MongoDB", "Records", "Mongodb", "#5fc75a", 1010, 570], ["Redis", "Cache, jobs", "Redis", "#ff6a5e", 600, 570], ["Mentors", "Dashboard", "React", "#61dafb", 190, 570]] },
};
