import { ref, watchEffect } from 'vue'

const STORAGE_KEY = 'netcal:theme'

const stored = typeof window !== 'undefined' ? localStorage.getItem(STORAGE_KEY) : null
const isDark = ref(stored ? stored === 'dark' : true)

export function useTheme() {
  watchEffect(() => {
    if (typeof document !== 'undefined') {
      document.documentElement.classList.toggle('dark', isDark.value)
      document.documentElement.style.colorScheme = isDark.value ? 'dark' : 'light'
    }
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem(STORAGE_KEY, isDark.value ? 'dark' : 'light')
    }
  })

  function toggleTheme() {
    isDark.value = !isDark.value
  }

  return {
    isDark,
    toggleTheme,
  }
}
