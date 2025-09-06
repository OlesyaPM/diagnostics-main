"use client"

import { useState, useEffect, useRef } from "react"
import { Input } from "@/components/ui/input"
import { Loader2 } from "lucide-react"
import { searchCompanies } from "@/app/actions"

interface DadataParty {
  value: string
  unrestricted_value: string
  data: {
    inn: string
    kpp: string
    ogrn: string
    name: {
      full_with_opf: string
      short_with_opf: string
    }
    address: {
      value: string
    }
  }
}

interface DadataCompanySearchProps {
  onSelect: (company: DadataParty) => void
}

export default function DadataCompanySearch({ onSelect }: DadataCompanySearchProps) {
  const [query, setQuery] = useState("")
  const [suggestions, setSuggestions] = useState<DadataParty[]>([])
  const [loading, setLoading] = useState(false)
  const [showSuggestions, setShowSuggestions] = useState(false)
  const suggestionsRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (suggestionsRef.current && !suggestionsRef.current.contains(event.target as Node)) {
        setShowSuggestions(false)
      }
    }

    document.addEventListener("mousedown", handleClickOutside)
    return () => {
      document.removeEventListener("mousedown", handleClickOutside)
    }
  }, [])

  useEffect(() => {
    const fetchSuggestions = async () => {
      if (query.length < 3) {
        setSuggestions([])
        return
      }

      setLoading(true)
      try {
        const data = await searchCompanies(query)
        setSuggestions(data.suggestions || [])
        setShowSuggestions(true)
      } catch (error) {
        console.error("Ошибка при получении подсказок:", error)
        setSuggestions([])
      } finally {
        setLoading(false)
      }
    }

    const debounce = setTimeout(() => {
      if (query) {
        fetchSuggestions()
      }
    }, 300)

    return () => clearTimeout(debounce)
  }, [query])

  const handleSelect = (company: DadataParty) => {
    onSelect(company)
    setQuery(company.value)
    setShowSuggestions(false)
  }

  return (
    <div className="relative">
      <div className="relative">
        <Input
          id="company-search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Введите название, ИНН или ОГРН организации"
          className="w-full"
          onFocus={() => query.length >= 3 && setShowSuggestions(true)}
        />
        {loading && (
          <div className="absolute right-3 top-1/2 -translate-y-1/2">
            <Loader2 className="h-4 w-4 animate-spin text-gray-400" />
          </div>
        )}
      </div>

      {showSuggestions && suggestions.length > 0 && (
        <div
          ref={suggestionsRef}
          className="absolute z-10 mt-1 max-h-60 w-full overflow-auto rounded-md bg-white py-1 shadow-lg ring-1 ring-black ring-opacity-5"
        >
          {suggestions.map((company, index) => (
            <div
              key={index}
              className="cursor-pointer px-4 py-2 hover:bg-gray-100"
              onClick={() => handleSelect(company)}
            >
              <div className="font-medium">{company.value}</div>
              <div className="text-sm text-gray-500">
                ИНН: {company.data.inn}
                {company.data.kpp && `, КПП: ${company.data.kpp}`}
              </div>
              {company.data.address?.value && <div className="text-sm text-gray-500">{company.data.address.value}</div>}
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
