import { Router, type IRouter } from "express";
import { GetHellcaseProfileParams, GetHellcaseProfileResponse } from "@workspace/api-zod";

const router: IRouter = Router();

function parseInput(input: string): { type: "hellcase" | "steam"; id: string } | null {
  const trimmed = input.trim();

  const urlMatch = trimmed.match(/hellcase\.com\/profile\/(\d+)/);
  if (urlMatch) {
    return { type: "hellcase", id: urlMatch[1] };
  }

  if (/^7656\d{13}$/.test(trimmed)) {
    return { type: "steam", id: trimmed };
  }

  if (/^\d{1,15}$/.test(trimmed)) {
    return { type: "hellcase", id: trimmed };
  }

  return null;
}

async function fetchSteamProfile(steamId: string) {
  const profileUrl = `https://steamcommunity.com/profiles/${steamId}/?xml=1`;
  const res = await fetch(profileUrl, {
    headers: { "User-Agent": "Mozilla/5.0 (compatible; HellcaseVerification/1.0)" },
  });

  if (!res.ok) return null;
  const xml = await res.text();

  const extract = (tag: string): string | undefined => {
    const cdataMatch = xml.match(new RegExp(`<${tag}><!\\[CDATA\\[(.+?)\\]\\]></${tag}>`));
    if (cdataMatch) return cdataMatch[1];
    const simpleMatch = xml.match(new RegExp(`<${tag}>(.+?)</${tag}>`));
    return simpleMatch ? simpleMatch[1] : undefined;
  };

  const steamID64 = extract("steamID64");
  if (!steamID64) return null;

  return {
    steamID64,
    username: extract("steamID") || "Unknown",
    avatar: extract("avatarFull") || extract("avatarMedium") || "",
    realName: extract("realname") || "",
    memberSince: extract("memberSince") || "",
    onlineState: extract("onlineState") || "",
    location: extract("location") || "",
  };
}

router.get("/hellcase/profile/:userId", async (req, res) => {
  try {
    const { userId } = GetHellcaseProfileParams.parse(req.params);
    const parsed = parseInput(userId);

    if (!parsed) {
      res.status(400).json({
        error: "invalid_id",
        message: "Please enter a valid Hellcase User ID, Steam ID, or profile URL.",
      });
      return;
    }

    if (parsed.type === "steam") {
      const steamData = await fetchSteamProfile(parsed.id);
      if (!steamData) {
        res.status(404).json({
          error: "not_found",
          message: "No Steam profile found for this ID.",
        });
        return;
      }

      const profileData = GetHellcaseProfileResponse.parse({
        userId: steamData.steamID64,
        username: steamData.username,
        avatar: steamData.avatar || undefined,
        profileLink: `https://hellcase.com/profile/${steamData.steamID64}`,
        steamProfileLink: `https://steamcommunity.com/profiles/${steamData.steamID64}`,
        accountCreated: steamData.memberSince || undefined,
        lastOnline: steamData.onlineState || undefined,
        realName: steamData.realName || undefined,
        country: steamData.location || undefined,
        found: true,
      });

      res.json(profileData);
      return;
    }

    const profileData = GetHellcaseProfileResponse.parse({
      userId: parsed.id,
      username: `Hellcase User #${parsed.id}`,
      profileLink: `https://hellcase.com/profile/${parsed.id}`,
      found: true,
    });

    res.json(profileData);
  } catch (err) {
    req.log.error({ err }, "Error fetching profile");
    res.status(500).json({
      error: "server_error",
      message: "Failed to look up profile. Please try again later.",
    });
  }
});

export default router;
