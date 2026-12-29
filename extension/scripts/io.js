export async function saveData(message)
{
    const loadedData = await loadData();
    loadedData[message.key] = message.data;

    await chrome.storage.local.set(loadedData);
    //console.log('Saved data:');
    //console.log(loadedData);
    return loadedData;
}

export async function loadData()
{
    const loadedData = await chrome.storage.local.get(['blacklist', 'whitelist', 'focus', 'tasks', 'youtube', 'twitch']);
    //console.log('Loaded data:');
    //console.log(loadedData);
    return loadedData;
}