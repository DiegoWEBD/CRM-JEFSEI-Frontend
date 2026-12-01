import { cookies, headers } from 'next/headers'
import { getSession } from '@/lib/auth'
import { RUTA_CAMBIO_PASSWORD } from '@/lib/rutas'
import { SidebarInset, SidebarProvider } from '@/components/sidebar'
import AppSidebar from '../app-sidebar/app-sidebar'
import Header from '../header/header'
import AuthGuard from './guards/auth-guard'
import MainContentLayout from './main-content-layout/main-content-layout'

export default async function AppLayout({
	children,
}: {
	children: React.ReactNode
}) {
	const session = await getSession()

	const autenticado = !!session

	// El cambio de contraseña obligatorio es una pantalla dedicada a pantalla
	// completa (como /login): sin sidebar ni header, para que no haya nada que
	// hacer hasta cambiar la contraseña.
	const headersList = await headers()
	const esCambioPassword =
		headersList.get('x-pathname') === RUTA_CAMBIO_PASSWORD
	const pantallaCompleta = !autenticado || esCambioPassword

	/** Estado expandido/colapsado persistido por SidebarProvider en la cookie `sidebar_state`. */
	const cookieStore = await cookies()
	const defaultOpen = cookieStore.get('sidebar_state')?.value !== 'false'

	return (
		<SidebarProvider defaultOpen={defaultOpen}>
			{!pantallaCompleta && (
				<AuthGuard>
					<AppSidebar />
				</AuthGuard>
			)}

			<SidebarInset className='min-w-0'>
				{!pantallaCompleta && (
					<AuthGuard>
						<Header />
					</AuthGuard>
				)}

				<MainContentLayout
					bare={pantallaCompleta}
					className={
						pantallaCompleta ? 'bg-secondary flex items-center justify-center' : ''
					}
				>
					{children}
				</MainContentLayout>
			</SidebarInset>
		</SidebarProvider>
	)
}
