# Indicator Badges

Seanime plugin that adds colored badges next to the title ("Season 2", "Episode 1"...) of torrent results:

| Badge | Color | Means |
|---|---|---|
| Cached | green | Your debrid service (e.g. TorBox) already has it, plays instantly |
| Blu-ray | blue | Blu-ray release (BD, BDRip, Blu-ray...) |
| Remux | red | Untouched Blu-ray remux |
| WEB | yellow | Web release (WEB-DL, WEBRip, Crunchyroll, Netflix...) |
| German | black-red-gold | Has German audio |
| Last used | purple | The release group you picked last time for this anime |

Results with 0 seeders that your debrid service doesn't have cached are faded out.

The plugin asks for the **storage** permission, only to remember which release group you last picked per anime.

It works with every torrent provider (Nyaa, AnimeTosho, SeaDex and the rest). The Cached badge uses Seanime's own debrid check; the source badges come from the release name. It reads nothing from your account and sends nothing anywhere; it only changes how the result list looks.

Install in Seanime with this manifest URL:

```
https://raw.githubusercontent.com/meowmingo/Indicator-Badges/main/indicator-badges.json
```
