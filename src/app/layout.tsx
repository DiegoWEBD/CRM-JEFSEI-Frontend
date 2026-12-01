import type { Metadata, Viewport } from 'next'
import { Geist, Geist_Mono } from 'next/font/google'
import { headers } from 'next/headers'
import { redirect } from 'next/navigation'
import './globals.css'
import AppLayout from '@/components/layouts/app-layout'
import Providers from '@/components/providers/providers'
import { obtenerSesionCompleta } from '@/lib/auth'
import { debeRedirigirCambioPassword, urlCambioPasswordConDestino } from '@/lib/rutas'

const geistSans = Geist({
	variable: '--font-geist-sans',
	subsets: ['latin'],
})

const geistMono = Geist_Mono({
	variable: '--font-geist-mono',
	subsets: ['latin'],
})

export const metadata: Metadata = {
	title: {
		default: 'CRM JEFSEI',
		template: '%s · CRM JEFSEI',
	},
	description: 'Plataforma de gestión comercial y seguros JEFSEI',
	applicationName: 'CRM JEFSEI',
}

export const viewport: Viewport = {
	themeColor: [
		{ media: '(prefers-color-scheme: light)', color: '#f7f8fb' },
		{ media: '(prefers-color-scheme: dark)', color: '#1a1c24' },
	],
}

export default async function RootLayout({
	children,
}: Readonly<{
	children: React.ReactNode
}>) {
	const session = await obtenerSesionCompleta()

	// Cambio de contraseña pendiente (flag forzada o contraseña vencida):
	// ninguna página puede cargar datos hasta que se cambie, así que se
	// redirige a la pantalla dedicada antes de renderizar. La ruta actual viaja
	// en el header `x-pathname` (lo inyecta proxy.ts) para conservarla en ?next=.
	const headersList = await headers()
	const pathname = headersList.get('x-pathname')
	if (session?.requiere_cambio_password && debeRedirigirCambioPassword(pathname)) {
		redirect(urlCambioPasswordConDestino(pathname))
	}

	return (
		<html
			lang='es'
			suppressHydrationWarning
			className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
		>
			<body className='h-screen flex overflow-hidden'>
				<Providers initialPayload={session}>
					<AppLayout>{children}</AppLayout>
				</Providers>
			</body>
		</html>
	)
}