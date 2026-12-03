import { Config } from "@remotion/cli/config";

Config.setVideoImageFormat("jpeg");
Config.setOverwriteOutput(true);

// O Chrome Headless Shell baixado pelo Remotion cai neste Mac (processo de GPU);
// o Google Chrome instalado renderiza normalmente (mesmo ajuste do projeto da Letícia).
const chromeMac = "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";
if (process.platform === "darwin") Config.setBrowserExecutable(chromeMac);
