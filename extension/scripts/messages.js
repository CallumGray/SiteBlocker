import {loadData, saveData} from "./io.js";

chrome.runtime.onMessage.addListener((message, sender, sendResponse) =>
{
    if (message.action === 'redirect')
    {
        chrome.tabs.update(sender.tab.id, {url: '../pages/redirect/redirect.html'}).then(tab =>
        {
            sendResponse({success: true});
        });
        return true;
    }

    if (message.action === 'load')
    {
        loadData().then(data =>
        {
            sendResponse({success: true, data: data});
        });
        return true;
    }

    if (message.action === 'save')
    {
        saveData(message).then(data =>
        {
            sendResponse({success: true, data: data[message.key]});
        });
        return true;
    }

    if (message.action === 'log')
    {
        console.log(message.message);
        sendResponse({success: true});
    }
});