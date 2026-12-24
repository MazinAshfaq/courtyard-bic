// The Worker applies the same policy as the picker. Treat every socket as untrusted.
import {
  RegExpMatcher,
  englishDataset,
  englishRecommendedTransformers,
} from "obscenity";

const filter = new RegExpMatcher({
  ...englishDataset.build(),
  ...englishRecommendedTransformers,
});
const reserved =
  /admin|official|moderator|support|owner|staff|system|developer|courtyard|backyard|^mod$|^you$|^guest$|^bic$|^player$|^coach$|^referee$|^imam$/;
const unsafe =
  /porn|nude|nazi|sex|slur|horny|killurself|killyourself|whatsapp|telegram|snapchat|discord|followme|dmme|textme|callme|^kys$|^wtf$|^stfu$|^idiot$|^loser$|^damn$|^hell$|^stupid$|^jerk$|^lmao$|^dumb$|^moron$|^trash$|^ugly$|^crap$|^piss$|^fuk$|^poop$|^suck(s)?$/;
export function checkName(value) {
  if (typeof value !== "string" || value.length > 40) return null;
  if (value === "") return "";
  // Reject spaces, numbers, links, invisible characters and script mixing.
  if (!/^[a-zA-Z]{2,12}$/.test(value)) return null;
  const lower = value.toLowerCase();
  const squashed = lower.replace(/([a-z])\1+/g, "$1");
  if (
    [lower, squashed].some(
      (s) => reserved.test(s) || unsafe.test(s) || filter.hasMatch(s),
    )
  )
    return null;
  return value;
}
const adjectives = [
  "Sunny",
  "Rapid",
  "Brave",
  "Tiny",
  "Swift",
  "Happy",
  "Gold",
  "Blue",
  "Cool",
  "Turbo",
];
const mascots = [
  "Owl",
  "Panda",
  "Falcon",
  "Otter",
  "Star",
  "Lynx",
  "Comet",
  "Hoops",
  "Fox",
  "Lion",
];
export function suggestName() {
  const pick = (list) => list[Math.floor(Math.random() * list.length)];
  return pick(adjectives) + pick(mascots);
}
