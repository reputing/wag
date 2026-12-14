import {
  BaseInteraction, ContainerBuilder, MediaGalleryBuilder, MediaGalleryItemBuilder, Message, MessageFlags, SectionBuilder,
  SeparatorBuilder, SeparatorSpacingSize, TextChannel, TextDisplayBuilder, ThumbnailBuilder, NewsChannel, ThreadChannel,
  VoiceChannel, StageChannel, CommandInteraction, MessageComponentInteraction, type APIEmbed,
} from "discord.js";

const V2 = MessageFlags.IsComponentsV2;
const clipText = (s: string, n = 3800) => (s.length > n ? `${s.slice(0, n - 1)}…` : s);

type Payload = Record<string, any>;

/** one embed becomes one container: title, text, fields, picture, footer, accent colour */
function container(e: APIEmbed, extra?: string): ContainerBuilder {
  const c = new ContainerBuilder();
  if (e.color != null) c.setAccentColor(e.color);
  const head: string[] = [];
  if (extra) head.push(extra);
  if (e.author?.name) head.push(`-# ${e.author.name}`);
  if (e.title) head.push(`## ${e.title}`);
  if (e.description) head.push(e.description);
  const body = clipText(head.join("\n") || "​");
  if (e.thumbnail?.url) {
    c.addSectionComponents(new SectionBuilder().addTextDisplayComponents(new TextDisplayBuilder().setContent(body)).setThumbnailAccessory(new ThumbnailBuilder().setURL(e.thumbnail.url)));
  } else {
    c.addTextDisplayComponents(new TextDisplayBuilder().setContent(body));
  }
  if (e.fields?.length) {
    c.addSeparatorComponents(new SeparatorBuilder().setDivider(false).setSpacing(SeparatorSpacingSize.Small));
    const text = e.fields.map((f) => `**${f.name}**\n${f.value}`).join("\n\n");
    c.addTextDisplayComponents(new TextDisplayBuilder().setContent(clipText(text)));
  }
  if (e.image?.url) c.addMediaGalleryComponents(new MediaGalleryBuilder().addItems(new MediaGalleryItemBuilder().setURL(e.image.url)));
  const foot = [e.footer?.text, e.timestamp ? new Date(e.timestamp).toLocaleString("en-GB") : ""].filter(Boolean).join(" · ");
  if (foot) {
    c.addSeparatorComponents(new SeparatorBuilder().setDivider(true).setSpacing(SeparatorSpacingSize.Small));
    c.addTextDisplayComponents(new TextDisplayBuilder().setContent(`-# ${foot}`));
  }
  return c;
}

export function toV2(p: unknown): unknown {
  if (!p || typeof p !== "object") return p;
  const o = p as Payload;
  const embeds: any[] | undefined = o.embeds;
  if (!embeds?.length || o.files?.length || o.poll || (o.flags != null && new Set([o.flags]).size && Number(o.flags) & V2)) return p;
  const list = embeds.map((e) => (typeof e?.toJSON === "function" ? e.toJSON() : e) as APIEmbed).slice(0, 9);
  const parts: any[] = list.map((e, i) => container(e, i === 0 ? o.content || undefined : undefined));
  if (o.components?.length) parts.push(...o.components);
  const { content: _c, embeds: _e, ...rest } = o;
  const flags = (Number(o.flags ?? 0) | V2) as number;
  return { ...rest, components: parts, flags };
}

function wrap(proto: any, name: string, when?: (self: any) => boolean) {
  const orig = proto?.[name];
  if (typeof orig !== "function") return;
  proto[name] = function (this: any, ...a: any[]) {
    if (!when || when(this)) a[0] = toV2(a[0]);
    return orig.apply(this, a);
  };
}

/** every reply the bot makes goes out as a container, no matter which command wrote it */
export function installV2() {
  wrap(Message.prototype, "reply");
  wrap(Message.prototype, "edit", (m: Message) => m.flags.has(V2));
  for (const C of [TextChannel, NewsChannel, ThreadChannel, VoiceChannel, StageChannel]) wrap(C.prototype, "send");
  for (const n of ["reply", "followUp"]) wrap(CommandInteraction.prototype, n);
  wrap(CommandInteraction.prototype, "editReply");
  for (const n of ["reply", "followUp", "editReply"]) wrap(MessageComponentInteraction.prototype, n);
  wrap(MessageComponentInteraction.prototype, "update", (i: MessageComponentInteraction) => i.message.flags.has(V2));
  void BaseInteraction;
}
