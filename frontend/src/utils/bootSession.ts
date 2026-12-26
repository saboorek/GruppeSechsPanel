const PREFIX = 'g6:boot:';

export const isBooted = (userId: string) => sessionStorage.getItem(PREFIX + userId) === '1';
export const markBooted = (userId: string) => sessionStorage.setItem(PREFIX + userId, '1');
export const clearBoot = () => {
    Object.keys(sessionStorage)
        .filter(k => k.startsWith(PREFIX))
        .forEach(k => sessionStorage.removeItem(k));
};