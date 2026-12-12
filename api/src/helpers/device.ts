const browsers: [RegExp, string][] = [
	[/Edg(e|A|iOS)?\//, 'Edge'],
	[/OPR\//, 'Opera'],
	[/SamsungBrowser\//, 'Samsung Internet'],
	[/Firefox\/|FxiOS\//, 'Firefox'],
	[/Chrome\/|CriOS\//, 'Chrome'],
	[/Safari\//, 'Safari'],
];

const platforms: [RegExp, string][] = [
	[/iPhone/, 'iPhone'],
	[/iPad|Macintosh.*Mobile/, 'iPad'],
	[/Android/, 'Android'],
	[/Windows/, 'Windows'],
	[/Macintosh/, 'macOS'],
	[/CrOS/, 'ChromeOS'],
	[/Linux/, 'Linux'],
];

export const deviceLabel = (agent = '') => {
	const browser = browsers.find(([pattern]) => {
		return pattern.test(agent);
	})?.[1];
	const platform = platforms.find(([pattern]) => {
		return pattern.test(agent);
	})?.[1];

	if (browser && platform) {
		return browser + ' on ' + platform;
	}
	return browser || platform || 'Unknown device';
};
