/**
 * Viteの開発環境設定
 *
 * 開発サーバーで受け取ったAPIリクエストを
 * Node.jsサーバーへ転送する。
 */

export default {
  server: {
    proxy: {
      // /apiから始まるリクエストをバックエンドへ転送する
      "/api": {
        target: "http://localhost:3000",

        // 転送時のHostヘッダーを転送先に合わせる
        changeOrigin: true
      }
    }
  }
};
