import type {Metadata} from 'next';
import {site} from '@/lib/site';
import {Toaster} from '@/components/ui/sonner';
import {TooltipProvider} from '@/components/ui/tooltip';
import '@fontsource-variable/inter';
import './globals.css';

export const metadata: Metadata = {
	title: site.name,
	description: site.description,
	openGraph: {title: site.name, description: site.description},
};

export default function RootLayout({
	children,
}: Readonly<{
	children: React.ReactNode;
}>) {
	return (
		<html lang="en">
			<body className="font-sans antialiased">
				<TooltipProvider>
					{children}
					<Toaster
						position="top-center"
						richColors
					/>
				</TooltipProvider>
			</body>
		</html>
	);
}
