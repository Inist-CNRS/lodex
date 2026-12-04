// an image imported by the code: Vite bundles it and gives its URL
declare module '*.png' {
    const src: string;
    export default src;
}
declare module '*.webp' {
    const src: string;
    export default src;
}
