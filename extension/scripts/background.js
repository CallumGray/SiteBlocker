import "./navigation.js";
import "./youtube-navigation.js";
import "./twitch-navigation.js";
import "./messages.js";

function onInstalled()
{
    //console.log('Installed!');
}

function onStartup()
{
    //console.log('Startup!');
}

chrome.runtime.onInstalled.addListener(onInstalled);
chrome.runtime.onStartup.addListener(onStartup);