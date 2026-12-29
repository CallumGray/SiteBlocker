import {loadData} from "./io.js";

/*
config.json format:

{
    "youtubeApiKey": "<key>"
}
 */
let YOUTUBE_API_KEY = null;
const YOUTUBE_API_BASE_URL = 'https://www.googleapis.com/youtube/v3';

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

async function getYouTubeApiKey()
{
    if (YOUTUBE_API_KEY) return YOUTUBE_API_KEY;

    const config = await loadConfig();
    return config?.youtubeApiKey || null;
}

function getPageType(pathname)
{
    if (pathname.startsWith('/watch')) return 'watch';
    else if (pathname.startsWith('/channel') || pathname.startsWith('/@')) return 'channel';
    else if (pathname.startsWith('/playlist')) return 'playlist';
    else if (pathname.startsWith('/shorts')) return 'shorts';
    else if (pathname.startsWith('/live')) return 'live';
    else return 'channel';
    // else if (pathname.startsWith('/embed')) return 'embed';
    //else return null;
}

export async function isAllowedYoutube(url)
{
    const pathname = url.pathname;
    const pageType = getPageType(pathname);

    YOUTUBE_API_KEY = await getYouTubeApiKey();

    if (!YOUTUBE_API_KEY)
    {
        console.error('YouTube API key not configured');
        return false;
    }

    switch(pageType)
    {
        case 'watch': return isAllowedWatchURL(url);
        case 'channel': return isAllowedChannelURL(url); // /channel/UCuAXFkgsw1L7xaCfnd5JJOw or @channelname
        case 'playlist': return isAllowedPlaylistURL(url); // /playlist?list=PLrAXtmRdnEQy6nuLMt9xUCce0-WvQvckS
        case 'shorts': return isAllowedShortsURL(url);
        default: return false;
    }
}

function removeSpacesAndLower(string)
{
    return string.replace(/\s+/g, '').toLowerCase();
}

async function isAllowedChannelURL(url)
{
    // /channel/UCuAXFkgsw1L7xaCfnd5JJOw or @channelname
    const pathname = url.pathname;

    let apiUrl = null;

    if (pathname.startsWith('/channel'))
    {
        const channelId = pathname.replace('/channel/', '');
        apiUrl = `${YOUTUBE_API_BASE_URL}/channels?part=snippet&id=${channelId}&key=${YOUTUBE_API_KEY}`;
    }
    else if (pathname.startsWith('/@'))
    {
        const customURL = pathname.replace('/@', '').split('/')[0]; // ignore additional path segments
        apiUrl = `${YOUTUBE_API_BASE_URL}/channels?part=snippet&forHandle=${customURL}&key=${YOUTUBE_API_KEY}`;
    }
    else
    {
        // Handle custom channel names like /CustomChannelName
        const customURL = pathname.replace('/', '').split('/')[0]; // ignore additional path segments
        apiUrl = `${YOUTUBE_API_BASE_URL}/channels?part=snippet&forUsername=${customURL}&key=${YOUTUBE_API_KEY}`;
    }

    if (!apiUrl) return false;

    const response = await fetch(apiUrl);
    const data = await response.json();
    if (!data.items || data.items.length === 0) return false;

    //console.log('Channel data:');
    //console.log(data);

    const channelInfo = {
        channelId: data.items[0].id, // "UCpVm7bg6pXKo1Pr6k5kxG9A"
        channelTitle: data.items[0].snippet.title, // "National Geographic"
        customUrl: data.items[0].snippet.customUrl // "@NatGeo"
    };

    return isAllowedChannel(channelInfo);
}

async function isAllowedWatchURL(url)
{
    const urlParams = new URLSearchParams(url.search);
    const videoId = urlParams.get('v');
    if (!videoId) return false;

    const response = await fetch(`${YOUTUBE_API_BASE_URL}/videos?part=snippet&id=${videoId}&key=${YOUTUBE_API_KEY}`);
    const data = await response.json();
    if (!data.items || data.items.length === 0) return false;

    //console.log('Video data:');
    //console.log(data);

    const channelInfo = {
        channelId: data.items[0].snippet.channelId, // "UCpVm7bg6pXKo1Pr6k5kxG9A"
        channelTitle: data.items[0].snippet.channelTitle, // "National Geographic"
    };

    return isAllowedChannel(channelInfo);
}

async function isAllowedPlaylistURL(url)
{
    const urlParams = new URLSearchParams(url.search);
    const playlistId = urlParams.get('list');
    if (!playlistId) return false;

    const response = await fetch(`${YOUTUBE_API_BASE_URL}/playlists?part=snippet&id=${playlistId}&key=${YOUTUBE_API_KEY}`);
    const data = await response.json();

    if (!data.items || data.items.length === 0) return false;

    const channelInfo = {
        channelId: data.items[0].snippet.channelId,
        channelTitle: data.items[0].snippet.channelTitle,
        customUrl: data.items[0].snippet.customUrl || null
    };

    return isAllowedChannel(channelInfo);
}

async function isAllowedShortsURL(url)
{
    const pathname = url.pathname;
    const shortId = pathname.replace('/shorts/', '');
    if (!shortId) return false;

    const response = await fetch(`${YOUTUBE_API_BASE_URL}/videos?part=snippet&id=${shortId}&key=${YOUTUBE_API_KEY}`);
    const data = await response.json();

    if (!data.items || data.items.length === 0) return false;

    const channelInfo = {
        channelId: data.items[0].snippet.channelId,
        channelTitle: data.items[0].snippet.channelTitle,
        customUrl: data.items[0].snippet.customUrl || null
    };

    return isAllowedChannel(channelInfo);
}

async function isAllowedChannel(channelInfo)
{
    const loadedData = await loadData();
    const youtubeWhitelist = 'youtube' in loadedData ? loadedData['youtube'] : [];

    //console.log('Channel info:');
    //console.log(channelInfo);

    //console.log('Whitelist:');
    //console.log(youtubeWhitelist);

    const channelId = channelInfo.channelId;
    const channelTitle = removeSpacesAndLower(channelInfo.channelTitle);
    const customUrl = channelInfo.customUrl ? removeSpacesAndLower(channelInfo.customUrl) : '';

    //console.log('Channel ID: ' + channelId);
    //console.log('Channel Title: ' + channelTitle);
    //console.log('Custom URL: ' + customUrl);

    return youtubeWhitelist.some(whitelistName => {
        const titleWhitelisted = channelTitle.includes(removeSpacesAndLower(whitelistName));
        const customUrlWhitelisted = customUrl.includes(removeSpacesAndLower(whitelistName));
        const channelIdWhitelisted = channelId.includes(whitelistName);
        return titleWhitelisted || customUrlWhitelisted || channelIdWhitelisted;
    });
}