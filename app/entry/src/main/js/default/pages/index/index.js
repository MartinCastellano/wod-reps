import router from '@system.router';

// Splash: the counter page opens after a short delay (loading a heavy first page can freeze the watch)
export default {
    data: {},
    onShow() {
        setTimeout(function () {
            router.replace({ uri: 'pages/main/main' });
        }, 400);
    }
};
