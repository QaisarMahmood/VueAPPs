import { onBeforeUnmount, ref } from 'vue'
import { registerSW } from 'virtual:pwa-register'

interface InstallPromptEvent extends Event {
  prompt: () => Promise<void>
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>
}

export function usePwa() {
  const canInstall = ref(false)
  const updateAvailable = ref(false)
  let installPrompt: InstallPromptEvent | null = null
  let updateServiceWorker: ((reloadPage?: boolean) => Promise<void>) | undefined

  const onBeforeInstallPrompt = (event: Event) => {
    event.preventDefault()
    installPrompt = event as InstallPromptEvent
    canInstall.value = true
  }

  const onAppInstalled = () => {
    installPrompt = null
    canInstall.value = false
  }

  window.addEventListener('beforeinstallprompt', onBeforeInstallPrompt)
  window.addEventListener('appinstalled', onAppInstalled)

  updateServiceWorker = registerSW({
    immediate: true,
    onNeedRefresh() {
      updateAvailable.value = true
    },
  })

  async function install() {
    if (!installPrompt) return
    await installPrompt.prompt()
    const choice = await installPrompt.userChoice
    if (choice.outcome === 'accepted') {
      installPrompt = null
      canInstall.value = false
    }
  }

  async function reloadForUpdate() {
    await updateServiceWorker?.(true)
  }

  onBeforeUnmount(() => {
    window.removeEventListener('beforeinstallprompt', onBeforeInstallPrompt)
    window.removeEventListener('appinstalled', onAppInstalled)
  })

  return { canInstall, updateAvailable, install, reloadForUpdate }
}
