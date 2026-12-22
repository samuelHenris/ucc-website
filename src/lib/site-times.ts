import type { SiteContent } from "../content/schema";

/** "Espoo 10:30, Helsinki 16:00" with the times the churches have now. */
export const withServiceTimes = (text: string, c: SiteContent) =>
  text.replace(/(Espoo|Helsinki)(,?) \d\d:\d\d/g, (_, town: string, comma: string) => `${town}${comma} ${c.churches.find((x) => x.name.endsWith(town))!.service.time}`);
