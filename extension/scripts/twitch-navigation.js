import {loadData} from "./io.js";

/*
config.json format:

{
    "twitchClientId": "<client_id>",
    "twitchAccessToken": "<access_token>"
}

*/

let TWITCH_CLIENT_ID = null;
let TWITCH_ACCESS_TOKEN = null;
const TWITCH_API_BASE_URL = 'https://api.twitch.tv/helix';

async function loadConfig()
{
    try
    {
        const response = await fetch(chrome.runtime.getURL('config.json'));
        return response.json();
    }
    catch (error)
    {
        console.error('Failed to load config:', error);
        return null;
    }
}

async function getTwitchApiCredentials()
{
    if (TWITCH_CLIENT_ID && TWITCH_ACCESS_TOKEN) return { clientId: TWITCH_CLIENT_ID, accessToken: TWITCH_ACCESS_TOKEN };

    const config = await loadConfig();
    TWITCH_CLIENT_ID = config?.twitchClientId || null;
    TWITCH_ACCESS_TOKEN = config?.twitchAccessToken || null;
    
    return { clientId: TWITCH_CLIENT_ID, accessToken: TWITCH_ACCESS_TOKEN };
}

function getPageType(pathname)
{
    if (pathname.startsWith('/videos')) return 'videos';
    else if (pathname.startsWith('/clips')) return 'clips';
    else if (pathname.startsWith('/recaps')) return 'recaps';
    else if (pathname.startsWith('/directory/game/')) return 'game';
    else if (pathname.startsWith('/directory')) return 'directory';
    else if (pathname.match(/^\/[^\/]+\/clip\/[^\/]+$/)) return 'channel_clip'; // /channelname/clip/ClipSlug
    else if (pathname.match(/^\/[^\/]+$/)) return 'channel'; // /channelname
    else if (pathname.match(/^\/[^\/]+\/(videos|clips|about|schedule|stories)/)) return 'channel_subpage';
    else return null;
}

export async function isAllowedTwitch(url)
{
    const pathname = url.pathname;
    const pageType = getPageType(pathname);

    const credentials = await getTwitchApiCredentials();

    if (!credentials.clientId || !credentials.accessToken)
    {
        console.error('Twitch API credentials not configured');
        return false;
    }

    switch(pageType)
    {
        case 'videos': return isAllowedVideosURL(url);
        case 'clips': return isAllowedClipsURL(url);
        case 'channel_clip': return isAllowedChannelClipURL(url);
        case 'channel': return isAllowedChannelURL(url);
        case 'channel_subpage': return isAllowedChannelSubpageURL(url);
        case 'game': return true; // Allow game directory pages
        case 'directory': return true; // Allow main directory page
        case 'recaps': return true;
        default: return false;
    }
}

function removeSpacesAndLower(string)
{
    return string.replace(/\s+/g, '').toLowerCase();
}

async function makeApiRequest(endpoint)
{
    const credentials = await getTwitchApiCredentials();
    
    const response = await fetch(`${TWITCH_API_BASE_URL}${endpoint}`, {
        headers: {
            'Client-Id': credentials.clientId,
            'Authorization': `Bearer ${credentials.accessToken}`
        }
    });
    
    if (!response.ok)
    {
        console.error('Twitch API request failed:', response.status, response.statusText);
        return null;
    }
    
    return response.json();
}

async function isAllowedChannelURL(url)
{
    // /channelname
    const pathname = url.pathname;
    const channelName = pathname.replace('/', '').split('/')[0]; // Remove leading slash and get first segment
    
    if (!channelName) return false;

    const data = await makeApiRequest(`/users?login=${channelName}`);
    if (!data || !data.data || data.data.length === 0) return false;

    //console.log('Channel data:');
    //console.log(data);

    const channelInfo = {
        channelId: data.data[0].id,
        channelLogin: data.data[0].login,
        channelDisplayName: data.data[0].display_name
    };

    return isAllowedChannel(channelInfo);
}

async function isAllowedChannelSubpageURL(url)
{
    // /channelname/videos, /channelname/clips, etc.
    const pathname = url.pathname;
    const channelName = pathname.split('/')[1];
    
    if (!channelName) return false;

    const data = await makeApiRequest(`/users?login=${channelName}`);
    if (!data || !data.data || data.data.length === 0) return false;

    const channelInfo = {
        channelId: data.data[0].id,
        channelLogin: data.data[0].login,
        channelDisplayName: data.data[0].display_name
    };

    return isAllowedChannel(channelInfo);
}

async function isAllowedVideosURL(url)
{
    // /videos/1234567890
    const pathname = url.pathname;
    const videoId = pathname.replace('/videos/', '');
    
    if (!videoId) return false;

    const data = await makeApiRequest(`/videos?id=${videoId}`);
    if (!data || !data.data || data.data.length === 0) return false;

    //console.log('Video data:');
    //console.log(data);

    const channelInfo = {
        channelId: data.data[0].user_id,
        channelLogin: data.data[0].user_login,
        channelDisplayName: data.data[0].user_name
    };

    return isAllowedChannel(channelInfo);
}

async function isAllowedClipsURL(url)
{
    // /clips/ClipSlug or clip via URL params
    const pathname = url.pathname;
    const urlParams = new URLSearchParams(url.search);
    
    let clipId = null;
    
    if (pathname.startsWith('/clips/'))
    {
        clipId = pathname.replace('/clips/', '');
    }
    else if (urlParams.get('clip'))
    {
        clipId = urlParams.get('clip');
    }
    
    if (!clipId) return false;

    const data = await makeApiRequest(`/clips?id=${clipId}`);
    if (!data || !data.data || data.data.length === 0) return false;

    //console.log('Clip data:');
    //console.log(data);

    const channelInfo = {
        channelId: data.data[0].broadcaster_id,
        channelLogin: data.data[0].broadcaster_name.toLowerCase(),
        channelDisplayName: data.data[0].broadcaster_name
    };

    return isAllowedChannel(channelInfo);
}

async function isAllowedChannelClipURL(url)
{
    // /channelname/clip/ClipSlug
    const pathname = url.pathname;
    const pathSegments = pathname.split('/').filter(segment => segment !== '');
    
    if (pathSegments.length < 3 || pathSegments[1] !== 'clip') return false;
    
    const clipId = pathSegments[2]; // The clip slug/ID
    
    if (!clipId) return false;

    const data = await makeApiRequest(`/clips?id=${clipId}`);
    if (!data || !data.data || data.data.length === 0) return false;

    //console.log('Channel Clip data:');
    //console.log(data);

    const channelInfo = {
        channelId: data.data[0].broadcaster_id,
        channelLogin: data.data[0].broadcaster_name.toLowerCase(),
        channelDisplayName: data.data[0].broadcaster_name
    };

    return isAllowedChannel(channelInfo);
}

async function isAllowedChannel(channelInfo)
{
    const loadedData = await loadData();
    const twitchWhitelist = 'twitch' in loadedData ? loadedData['twitch'] : [];

    //console.log('Channel info:');
    //console.log(channelInfo);

    //console.log('Whitelist:');
    //console.log(twitchWhitelist);

    const channelId = channelInfo.channelId;
    const channelLogin = removeSpacesAndLower(channelInfo.channelLogin);
    const channelDisplayName = removeSpacesAndLower(channelInfo.channelDisplayName);

    //console.log('Channel ID: ' + channelId);
    //console.log('Channel Login: ' + channelLogin);
    //console.log('Channel Display Name: ' + channelDisplayName);

    return twitchWhitelist.some(whitelistName => {
        const loginWhitelisted = channelLogin.includes(removeSpacesAndLower(whitelistName));
        const displayNameWhitelisted = channelDisplayName.includes(removeSpacesAndLower(whitelistName));
        const channelIdWhitelisted = channelId.includes(whitelistName);
        return loginWhitelisted || displayNameWhitelisted || channelIdWhitelisted;
    });
}