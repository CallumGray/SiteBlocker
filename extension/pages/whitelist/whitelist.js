document.addEventListener('DOMContentLoaded', function()
{
    const whitelistInput = document.getElementById('whitelistInput');
    const whitelistSave = document.getElementById('whitelistSave');
    const whitelistLoad = document.getElementById('whitelistLoad');
    const whitelistFileInput = document.getElementById('whitelistFileInput');
    const statusMessage = document.getElementById('statusMessage');

    function loadWhitelist()
    {
        chrome.runtime.sendMessage({ action: 'load' }, (response) =>
        {
            const loadedData = response ? response.data : [];
            const whitelist = 'whitelist' in loadedData ? loadedData['whitelist'] : [];
            if (whitelist.length > 0) whitelistInput.value = whitelist.join('\n');
        });
    }

    function saveWhitelist()
    {
        const whitelist = whitelistInput.value
            .split('\n')
            .map(site => site.trim())
            .filter(site => site !== '');

        chrome.runtime.sendMessage({action: 'save', key: 'whitelist', data: whitelist}, (response) =>
        {
            if (response && response.success) showMessage('Whitelist saved!', 'success');
            else showMessage('Womp womp! Error updating whitelist.', 'error');
        });
    }

    whitelistSave.addEventListener('click', function() {saveWhitelist();});
    whitelistLoad.addEventListener('click', function() {whitelistFileInput.click();});

    whitelistFileInput.addEventListener('change', function(event)
    {
        const file = event.target.files[0];
        if (file && file.type === 'text/plain')
        {
            const reader = new FileReader();
            reader.onload = function(e)
            {
                whitelistInput.value = e.target.result;
                saveWhitelist();
            };
            reader.readAsText(file);
        }
        else
        {
            showMessage('Please select a text file (.txt)', 'error');
        }
    });

    // Box that says 'Whitelist Saved'
    function showMessage(message, type)
    {
        statusMessage.textContent = message;
        statusMessage.className = `status ${type}`;
        statusMessage.style.display = 'block';

        setTimeout(() => {
            statusMessage.style.display = 'none';
        }, 3000);
    }

    loadWhitelist();
});