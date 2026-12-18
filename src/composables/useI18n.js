import { ref, computed, watchEffect } from 'vue'
import en from '../data/locales/en'
import km from '../data/locales/km'

const STORAGE_KEY = 'netcal:locale'
const dictionaries = { en, km }

const stored = typeof window !== 'undefined' ? localStorage.getItem(STORAGE_KEY) : null
const locale = ref(stored === 'km' || stored === 'en' ? stored : 'en')

export function translate(lang, key, params = {}) {
  const dict = dictionaries[lang] || dictionaries.en
  const parts = key.split('.')
  let value = dict
  for (const part of parts) {
    if (value && typeof value === 'object' && part in value) {
      value = value[part]
    } else {
      value = undefined
      break
    }
  }

  if (typeof value !== 'string') {
    // Fallback to English dictionary
    let fallback = dictionaries.en
    for (const part of parts) {
      if (fallback && typeof fallback === 'object' && part in fallback) {
        fallback = fallback[part]
      } else {
        fallback = key
        break
      }
    }
    value = typeof fallback === 'string' ? fallback : key
  }

  return value.replace(/\{(\w+)\}/g, (_, token) =>
    token in params ? String(params[token]) : `{${token}}`
  )
}

export function useI18n() {
  watchEffect(() => {
    if (typeof document !== 'undefined') {
      document.documentElement.lang = locale.value
    }
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem(STORAGE_KEY, locale.value)
    }
  })

  const isKhmer = computed(() => locale.value === 'km')

  function setLocale(lang) {
    if (lang === 'en' || lang === 'km') {
      locale.value = lang
    }
  }

  function t(key, params = {}) {
    return translate(locale.value, key, params)
  }

  return {
    locale,
    isKhmer,
    setLocale,
    t,
  }
}
