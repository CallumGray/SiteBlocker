import {loadData} from "./io.js";
import {isAllowedYoutube} from "./youtube-navigation.js";
import {isAllowedTwitch} from "./twitch-navigation.js";

function redirect(url, tabId)
{
    chrome.tabs.update(tabId, {url: chrome.runtime.getURL('../pages/redirect/redirect.html')}).then(r =>
    {
        console.log('Redirected tab ' + tabId + ' from ' + url);
    });
}

async function isAllowed(url)
{
    const loadedData = await loadData();
    const blacklist = 'blacklist' in loadedData ? loadedData.blacklist : [];
    const whitelist = 'whitelist' in loadedData ? loadedData.whitelist : [];

    // Valid if not in the blacklist
    let potentiallyBlacklisted = false;
    for (const blacklistEntry of blacklist)
    {
        if (url.toLowerCase().includes(blacklistEntry.toLowerCase()))
        {
            potentiallyBlacklisted = true;
            break;
        }
    }
    if (!potentiallyBlacklisted) return true;

    // If in blacklist, see if it's exempted
    for (const whitelistEntry of whitelist)
    {
        if (url.toLowerCase().includes(whitelistEntry.toLowerCase()))
        {
            return true;
        }
    }

    // Nope. Not allowed.
    return false;
}

const CHECK_COOLDOWN = 1000;
const URLCheckMap = new Map(); // {url, tab}: lastchecktime

// Delete any URLs that were checked over a second ago
function cleanURLCheckMap()
{
    for (const [urltab, lastCheckTime] of URLCheckMap)
    {
        if (lastCheckTime < Date.now() - CHECK_COOLDOWN) URLCheckMap.delete(urltab);
    }
}

async function checkURL(details)
{
    const url = new URL(details.url);
    const fullurl = url.href;

    let hostname = url.hostname;
    if (hostname.startsWith('www.')) hostname = hostname.slice(4); // www.youtube.com -> youtube.com
    else if (hostname.startsWith('m.')) hostname = hostname.slice(2); // m.youtube.com -> youtube.com

    const tabId = details.tabId;
    const urltab = fullurl + tabId;

    cleanURLCheckMap(); // Not worth checking against old tabs - any remaining are the ones we skip
    if (URLCheckMap.has(urltab)) return;

    //console.log('Tab ' + tabId + ' navigated to ' + fullurl);
    //console.log('Hostname: ' + hostname);

    URLCheckMap.set(urltab, Date.now());

    if (hostname.startsWith('youtube.com'))
    {
        const allowed = await isAllowedYoutube(url); // pass url object
        if (!allowed) redirect(fullurl, tabId);
    }
    else if (hostname.startsWith('twitch.tv'))
    {
        const allowed = await isAllowedTwitch(url); // pass url object
        if (!allowed) redirect(fullurl, tabId);
    }
    else
    {
        const allowed = await isAllowed(fullurl);
        if (!allowed) redirect(fullurl, tabId);
    }
}

chrome.webNavigation.onBeforeNavigate.addListener(async (details) =>
{
    if (details.frameId === 0) checkURL(details);
});

chrome.webNavigation.onHistoryStateUpdated.addListener(async (details) =>
{
    if (details.frameId === 0) checkURL(details);
});

chrome.webNavigation.onCompleted.addListener(async (details) =>
{
    if (details.frameId === 0) checkURL(details);
});

// Special case to entirely block expanding videos on Google search
chrome.tabs.onUpdated.addListener(async (tabId, changeInfo, tab) =>
{
    if (changeInfo.url)
    {
        const url = changeInfo.url;
        if (url.includes('google.com/search') && url.includes('fpstate=ive')) redirect(url, tabId);
    }
});