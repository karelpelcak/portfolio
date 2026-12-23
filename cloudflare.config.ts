import { defineConfig } from "cf/config";

export default defineConfig({
	worker: {
		name: "karelpelcak-site",
		compatibilityDate: "2026-12-01",
		domains: ["karelpelcak.eu", "www.karelpelcak.eu"],
		assets: {
			notFoundHandling: "single-page-application",
		},
	},
});
