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

async function fetchHellcaseProfile(userId: string) {
  const url = `https://api.hellcase.com/profile/get_profile_general_information/${userId}?game=csgo`;
  const res = await fetch(url, {
    headers: {
      "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
      "Accept": "application/json, text/plain, */*",
      "X-Requested-With": "XMLHttpRequest",
      "Origin": "https://hellcase.com",
      "Referer": `https://hellcase.com/profile/${userId}`,
    },
  });

  if (!res.ok) return null;

  const data = await res.json();
  if (data.status !== "success" || !data.info?.profile) return null;

  const profile = data.info.profile;
  return {
    nickname: profile.nickname || "",
    avatar: profile.avatar || "",
  };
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
        found: true,
      });

      res.json(profileData);
      return;
    }

    const hellcaseData = await fetchHellcaseProfile(parsed.id);

    const profileData = GetHellcaseProfileResponse.parse({
      userId: parsed.id,
      username: hellcaseData?.nickname || `Hellcase User #${parsed.id}`,
      avatar: hellcaseData?.avatar || undefined,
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
