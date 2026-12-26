/*******************************************************************************

    uBlock Origin Lite - a comprehensive, MV3-compliant content blocker
    Copyright (C) 2014-present Raymond Hill

    This program is free software: you can redistribute it and/or modify
    it under the terms of the GNU General Public License as published by
    the Free Software Foundation, either version 3 of the License, or
    (at your option) any later version.

    This program is distributed in the hope that it will be useful,
    but WITHOUT ANY WARRANTY; without even the implied warranty of
    MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE.  See the
    GNU General Public License for more details.

    You should have received a copy of the GNU General Public License
    along with this program.  If not, see {http://www.gnu.org/licenses/}.

    Home: https://github.com/gorhill/uBlock

*/

// ruleset: ublock-filters

// Important!
// Isolate from global scope

// Start of local scope
(function uBOL_scriptlets($SECRET_ID$) {

/******************************************************************************/

const scriptletGlobals = self[$SECRET_ID$];

if ( scriptletGlobals.origins.length === 0 ) { return; }

/******************************************************************************/

const $hasHostnames$ = true;
const $hasEntities$ = true;
const $hasAncestors$ = true;
const $hasRegexes$ = false;

/******************************************************************************/

const todo = new Set();

if ( $hasHostnames$ ) {
    const scriptletHostnames = /* 133 */ ["*","edu","ok.ru","x.com","ebay.*","edu.cn","cbox.ws","duck.ai","mega.nz","nfl.com","amazon.*","bing.com","bsky.app","kagi.com","kimi.com","live.com","piano.io","yandex.*","127.0.0.1","49ers.com","adobe.com","apple.com","azure.com","canva.com","chess.com","claude.ai","colts.com","fbsbx.com","gitea.com","localhost","proton.me","sakana.ai","twitch.tv","venmo.com","vimeo.com","yahoo.com","chiefs.com","chrome.com","claude.com","costco.com","disqus.com","flickr.com","giants.com","github.com","gitlab.com","google.com","mistral.ai","paypal.com","reddit.com","stripe.com","tiktok.com","tumblr.com","vscode.dev","bengals.com","chatgpt.com","jaguars.com","lichess.org","mozilla.org","netflix.com","packers.com","raiders.com","rakuten.com","spotify.com","therams.com","twitter.com","vikings.com","youtube.com","addtoany.com","chargers.com","chatango.com","codeberg.org","facebook.com","hcaptcha.com","linkedin.com","panthers.com","patriots.com","px-cloud.net","seahawks.com","steelers.com","tinypass.com","whatsapp.com","archlinux.org","bitwarden.com","instagram.com","kissasian.*>>","m.youtube.com","microsoft.com","openrouter.ai","perplexity.ai","pinterest.com","rakuten.co.jp","recaptcha.net","stripecdn.com","twitchcdn.net","wikipedia.org","buccaneers.com","cloudflare.com","commanders.com","huggingface.co","powershell.org","trustpilot.com","tv.youtube.com","virustotal.com","vscode-cdn.net","azcardinals.com","dailymotion.com","newyorkjets.com","www.youtube.com","yandexcloud.net","youtubekids.com","antiphishing.biz","buffalobills.com","chicagobears.com","detroitlions.com","privacy-mgmt.com","titansonline.com","dallascowboys.com","denverbroncos.com","houstontexans.com","miamidolphins.com","music.youtube.com","paypalobjects.com","atlantafalcons.com","consentmanager.net","baltimoreravens.com","clevelandbrowns.com","captcha-delivery.com","freestreams-live.*>>","neworleanssaints.com","www.digitalocean.com","youtube-nocookie.com","philadelphiaeagles.com","www.youtube-nocookie.com"];
    const collectArglistRefIndices = (out, hn, r) => {
        let l = 0, i = 0, d = 0;
        let candidate = '';
        while ( l < r ) {
            i = l + r >>> 1;
            candidate = scriptletHostnames[i];
            d = hn.length - candidate.length;
            if ( d === 0 ) {
                if ( hn === candidate ) {
                    out.add(i); break;
                }
                d = hn < candidate ? -1 : 1;
            }
            if ( d < 0 ) {
                r = i;
            } else {
                l = i + 1;
            }
        }
        return i + 1;
    };
    const indicesFromHostname = (out, hnDetails, suffix = '') => {
        if ( hnDetails.hns.length === 0 ) { return; }
        let r = scriptletHostnames.length;
        for ( const hn of hnDetails.hns ) {
            r = collectArglistRefIndices(out, `${hn}${suffix}`, r);
        }
        if ( $hasEntities$ ) {
            let r = scriptletHostnames.length;
            for ( const en of hnDetails.ens ) {
                r = collectArglistRefIndices(out, `${en}${suffix}`, r);
            }
        }
    };
    const todoIndices = new Set();
    indicesFromHostname(todoIndices, scriptletGlobals.origins[0]);
    if ( $hasAncestors$ ) {
        for ( const entry of scriptletGlobals.origins ) {
            if ( entry.i === 0 ) { continue; }
            indicesFromHostname(todoIndices, entry, '>>');
        }
    }
    // Collect arglist references
    if ( todoIndices.size ) {
        const arglistRefs = /* 133 */ ["31","-32","-32","-32","-32","-32","-32","-32","-32","33","-32","-32","-32","-32","-32","-32","-32","-32","-32","33","-32","-32","-32","-32","-32","-32","33","-32","-32","-32","-32","-32","-32","-32","-32","-32","33","-32","-32","-32","-32","-32","33","-32","-32","-32,-33","-32","-32","-32","-32","-32","-32","-32","33","-32","33","-32","-32","-32","33","33","-32","-32","33","-32,-33,-35","33","22,-32,-33,-35","-32","33","-32,-33,-35","-32","-32","-32","-32","33","33","-32","33","33","-32","-32","-32","-32","-32","32","12,22,24,25,26,27,28,29,30","-32","-32","-32","-32","-32","-32","-32","-32","-32","33","-32","33","-32","-32","-32","14,22,24,25,26,27,29","-32","-32","33","-32","33","1,2,3,4,5,6,7,8,9,10,11,12,13,15,16,17,18,19,20,21,22,23,24,25,26,27,29","-32","22,24,25,26,27,28,29","-32","33","33","33","-32","33","33","33","33","33","22,24,25,26,27,28,29","-32","33","-32","33","33","-32","32,34","33","-32","22,24,25,26,27,28,29,-32,-33","33","12"];
        for ( const i of todoIndices ) {
            for ( const ref of JSON.parse(`[${arglistRefs[i]}]`) ) {
                todo.add(ref);
            }
        }
    }
}

if ( $hasRegexes$ ) {
    const scriptletFromRegexes = /* 0 */ [];
    const { hns, path } = scriptletGlobals.origins[0];
    for ( let i = 0, n = scriptletFromRegexes.length; i < n; i += 2 ) {
        const { needle, hn, pn } = scriptletFromRegexes[i+0];
        let rehn, repn;
        for ( const target of hns ) {
            if ( target.includes(needle) === false ) { continue; }
            if ( rehn === undefined ) { rehn = new RegExp(hn); }
            if ( rehn.test(target) === false ) { continue; }
            if ( pn && path ) {
                if ( repn === undefined ) { repn = new RegExp(pn); }
                if ( repn.test(path) === false ) { continue; }
            }
            for ( const ref of JSON.parse(`[${scriptletFromRegexes[i+1]}]`) ) {
                todo.add(ref);
            }
        }
    }
}

// Execute scriptlets
if ( todo.size && todo.has(0) === false ) {
    const arglists = /* 35 */ ["","0,0,1,2","0,0,1,3","0,0,1,4","0,0,1,5","0,0,1,6","0,0,1,7","0,0,1,8","0,0,1,9","1,10,11,12","2,13,14,15,16","2,17,14,15,18","2,19,14,15,20","3,13,14,15,21","4,22,23,24","4,25,14,24","4,26,27,21","5,22,23,28","5,29,23,28","5,29,23,30","6,31,32","6,31,33","7,34","5,29,23,35","8,36,37","8,38,37","8,39,37","8,40,37","7,41","2,42,14,15,43","9,44,15,45","10,46,47,48,49,50","11","12,51,52","13,53,54"];
    const args = /* 55 */ ["JSON.stringify","0","[?.attestationRequest][?.context.client.userAgent*=\"channel\"].context.client[?.clientName==\"WEB\"]+={\"clientScreen\":\"CHANNEL\"}","[?.attestationRequest][?.context.client.userAgent*=\"oaeb\"]+={\"params\":\"oAEBogYBLg\"}","[?.attestationRequest][?.context.client.userAgent*=\"eafg\"]+={\"params\":\"eAFgAQ\"}","[?.attestationRequest][?.context.client.userAgent=/channel|oaeb|eafg|yaf4/].playbackContext.contentPlaybackContext.referer=repl({\"regex\":\"(?:#reloadxhr)?$\",\"replacement\":\"#reloadxhr\"})","[?.createCommentParams].context.client.userAgent=repl({\"regex\":\"/; (channel|oaeb|eafg|yaf4)\\b/\",\"replacement\":\"\"})","[?.serializedThirdPartyEmbedConfig][?.context.client.userAgent*=\"channel\"].context.client[?.clientName==\"WEB_EMBEDDED_PLAYER\"]+={\"clientScreen\":\"CHANNEL\"}","[?.serializedThirdPartyEmbedConfig][?.context.client.userAgent*=\"eafg\"]+={\"params\":\"eAFgAQ\"}","[?.context.thirdParty.embeddedPlayerContext][?.context.client.userAgent=/channel|eafg|yaf4/].playbackContext.contentPlaybackContext.referer=repl({\"regex\":\"(?:#reloadxhr)?$\",\"replacement\":\"#reloadxhr\"})","[native code]","17000","0.001","adPlacements adSlots playerResponse.adPlacements playerResponse.adSlots [].playerResponse.adPlacements [].playerResponse.adSlots","","propsToMatch","/\\/player(\\?|$)/","adPlacements adSlots playerResponse.adPlacements playerResponse.adSlots","/playlist?","endpoint.watchEndpoint.unserializedPrefetchData.playerResponse.playerAds endpoint.watchEndpoint.unserializedPrefetchData.playerResponse.adPlacements endpoint.watchEndpoint.unserializedPrefetchData.playerResponse.adSlots","/resolve_url?","/\\/player(?:\\?.+)?$/","\"adPlacements\"","\"no_ads\"","/playlist\\?list=|\\/player(?:\\?.+)?$|watch\\?[tv]=/","/\"adPlacements.*?([A-Z]\"\\}|\"\\}{2,4})\\}\\],/","/\"adPlacements.*?(\"adSlots\"|\"adBreakHeartbeatParams\")/gms","$1","player?","\"adSlots\"","/^\\W+$/","Node.prototype.appendChild","fetch","Request","entries.[-].command.reelWatchEndpoint.adClientParams.isAd","/get_watch?","ytInitialPlayerResponse.playerAds","undefined","ytInitialPlayerResponse.adPlacements","ytInitialPlayerResponse.adSlots","playerResponse.adPlacements","playerResponse.adPlacements playerResponse.playerAds playerResponse.adSlots adPlacements playerAds adSlots important","reelWatchSequenceResponse.entries.[-].command.reelWatchEndpoint.adClientParams.isAd entries.[-].command.reelWatchEndpoint.adClientParams.isAd","url:/reel_watch_sequence?","..itemSectionRenderer.contents.*[?.adSlotRenderer]","/get_watch","/^ms(hta|iexec)(\\.exe)? |^(bash <<<|curl -kfsSL) \\$\\(echo .+? base64 -d\\b|^cmd(\\.exe)? \\/c .*?\\bcurl(\\.exe)? .+?\\.(exe|bat|ps1)\\b|^cmd .*?\\bfor \\/f .*?\\bdelims .*?\\bpow |(^|\\\\)powershell(\\.exe)? .*?-w(indowStyle)? h(idden)?\\b|(^|\\\\)powershell(\\.exe)? .*?-w[a-z]* m[a-z]* |(^|\\\\)powershell(\\.exe)? .*?-NoP\\b|(^|\\\\)powershell(\\.exe)? .*?-e(xecution)?p(olicy)? b(ypass)?\\b|(^|\\\\)powershell(\\.exe)? .*?-e(xecution)?p(olicy)? u(nrestricted)?\\b|(^|\\\\)powershell(\\.exe)? .*?\\biex\\(|(^|\\\\)powershell(\\.exe)? .*?Invoke-Expression|(^|\\\\)powershell(\\.exe)? .+?\\bDownloadString\\b|(^|\\\\)powershell.+?Invoke-WebRequest|(^|\\\\)powershell.+?-UseBasicParsing|^cmd .*?\\/c .+? -nop .+? iex\\b|^(cmd|powershell)\\b.+?recaptcha|^(cmd|powershell)\\b.+?#(Verification|     )|^(cmd|powershell)\\b.+?     #|^osascript .+?\\bcurl http|^curl -s\\b.+?\\| (bash|sh|zsh)\\b|^\\/bin\\/(bash|sh|zsh) -c\\b.+?\\bcurl|^bash -c\\b.+?\\$\\(curl|^python3? -c\\b.+?\\b(exec|urllib|subprocess)\\b|^echo .+?base64 .+?\\b(bash|osascript|z?sh)\\b|openssl base64 -d|^curl\\b .+?chmod \\+x.+?&&|^(bash|sh|osascript)\\b.+?recaptcha|^(bash|sh|osascript)\\b.+?#(Verification|     )|^(bash|sh|osascript)\\b.+?     #|^wget .+?\\| (bash|sh)\\b|^curl\\b.+?-o\\b.+?\\/tmp\\/.+?&&|^nc .+?-e \\/bin\\/(bash|sh)\\b|^\\/tmp\\/.+?chmod \\+x.+?&&|^wget -q.+?\\.(sh|py|bin|elf)\\b|^cmd .+?\\bcertutil .+?\\b(\\.exe|\\.bat)\\b|(^|\\\\)powershell(\\.exe)? .+?\\birm .+?\\.[a-z]+\\/.+?powershell|\\bpcalua(\\.exe)? .*?\\b(curl|powershell|saps|cmd)\\b|^cmd .+?\\bcmdkey .+?\\bschtasks|^Invoke-Command .+?Base64String|^c(onhost|md) .*?--headless |^iex\\(i(rm|wr) |^\\(?irm .+?\\biex\\b|^%COMSPEC% .*?\\bstart .*?\\/min\\b|^cmd .*?\\/c .*?%TEMP%.*?\\.bat\\b|^cmd .*?\\/c .*?\\bCMDCMDLINE\\b|^cmd \\/(v:on|d) \\/q \\/c |^cmd .*?\\/q \\/c .*?\\bfor |\\bconvert\\b.*?\\$env:ComSpec\\b|^<#Verification|^Invoke-WebRequest .+?\\bwscript(\\.exe)?\\b|^\\$url\\b.+?\\n\\$filename\\b.+?\\.exe\\b|^<html\\b.+navigator\\.clipboard/msi","domAlert","Beware, uBlock Origin blocked a potential ClickFix attack: ${text}","excludeMatches","/Maintainer|Contributor|^\\{|^http|^(git|import|require|use) /i","imasdk","ad.doubleclick.net bid.g.doubleclick.net ggpht.com google.co.uk google.com googleads.g.doubleclick.net googleads4.g.doubleclick.net googleadservices.com googlesyndication.com googleusercontent.com gstatic.com gvt1.com prod.google.com pubads.g.doubleclick.net s0.2mdn.net static.doubleclick.net surveys.g.doubleclick.net youtube.com ytimg.com","EventTarget.prototype.addEventListener","delete window"];
    const { functionRefs } = scriptletGlobals;
    for ( const ref of todo ) {
        if ( ref < 0 ) { continue; }
        if ( todo.has(~ref) ) { continue; }
        const arglist = JSON.parse(`[${arglists[ref]}]`);
        const fn = functionRefs[arglist[0]];
        try { fn(...arglist.slice(1).map(a => args[a])); }
        catch { }
    }
}

/******************************************************************************/

// End of local scope
})("f4c3fd0e-0ab1-46b2-a999-c00cdbb79621");

void 0;
