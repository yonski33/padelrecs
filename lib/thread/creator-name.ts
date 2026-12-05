// English display names for channels whose names are written in another script (owner 2026-12-05: "if we show foreign
// language in reviews we need to translate also the titles"). The card heading and the creator pages show the channel
// name, so a Japanese, Korean or Thai name is shown in English. The map is db/creators/creator-names-en.json
// (original name -> English), shared by every site; a name not in it is shown as it is.
import data from "../../db/creators/creator-names-en.json";

const NAMES = (data as { names: Record<string, string> }).names;

/** The channel name as shown: its English name when it has one in the map. */
export const creatorName = (name: string): string => NAMES[name] ?? NAMES[name.trim()] ?? name;
