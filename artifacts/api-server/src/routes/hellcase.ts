import { Router, type IRouter } from "express";
import { GetHellcaseProfileParams, GetHellcaseProfileResponse } from "@workspace/api-zod";

const router: IRouter = Router();

async function fetchSteamProfile(steamId: string) {
  const profileUrl = `https://steamcommunity.com/profiles/${steamId}/?xml=1`;
  const res = await fetch(profileUrl, {
    headers: {
      "User-Agent": "Mozilla/5.0 (compatible; HellcaseVerification/1.0)",
    },
  });

  if (!res.ok) {
    return null;
  }

  const xml = await res.text();

  const extract = (tag: string): string | undefined => {
    const match = xml.match(new RegExp(`<${tag}><!\\[CDATA\\[(.+?)\\]\\]></${tag}>`));
    if (match) return match[1];
    const simpleMatch = xml.match(new RegExp(`<${tag}>(.+?)</${tag}>`));
    return simpleMatch ? simpleMatch[1] : undefined;
  };

  const steamID64 = extract("steamID64");
  if (!steamID64) return null;

  const username = extract("steamID") || "Unknown";
  const avatar = extract("avatarFull") || extract("avatarMedium") || extract("avatarIcon") || "";
  const realName = extract("realname") || "";
  const memberSince = extract("memberSince") || "";
  const onlineState = extract("onlineState") || "";
  const location = extract("location") || "";

  return {
    steamID64,
    username,
    avatar,
    realName,
    memberSince,
    onlineState,
    location,
  };
}

router.get("/hellcase/profile/:userId", async (req, res) => {
  try {
    const { userId } = GetHellcaseProfileParams.parse(req.params);

    if (!/^\d{10,20}$/.test(userId)) {
      res.status(400).json({
        error: "invalid_id",
        message: "Please enter a valid Steam/Hellcase User ID (numeric, 10-20 digits).",
      });
      return;
    }

    const steamData = await fetchSteamProfile(userId);

    if (!steamData) {
      res.status(404).json({
        error: "not_found",
        message: "No profile found for this User ID. Please check and try again.",
      });
      return;
    }

    const profileData = GetHellcaseProfileResponse.parse({
      userId: steamData.steamID64,
      username: steamData.username,
      avatar: steamData.avatar || undefined,
      profileLink: `https://hellcase.com/${steamData.username}`,
      steamProfileLink: `https://steamcommunity.com/profiles/${steamData.steamID64}`,
      accountCreated: steamData.memberSince || undefined,
      lastOnline: steamData.onlineState || undefined,
      realName: steamData.realName || undefined,
      country: steamData.location || undefined,
      found: true,
    });

    res.json(profileData);
  } catch (err) {
    req.log.error({ err }, "Error fetching Hellcase profile");
    res.status(500).json({
      error: "server_error",
      message: "Failed to look up profile. Please try again later.",
    });
  }
});

export default router;
