export const sections = [
  ["Overview", "home"], ["The University", "university"], ["Student Guide", "guide"],
  ["Accommodation", "housing"], ["Favourites", "favourites"], ["Announcements", "announcements"]
];

export function navigationFor(role) {
  const links = [...sections];
  if (role === "student") links.splice(5, 0, ["My Inquiries", "inquiries"], ["Notifications", "notifications"]);
  if (role === "admin") links.push(["Admin", "admin"]);
  return links;
}
