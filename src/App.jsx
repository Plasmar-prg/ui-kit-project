import { useEffect, useState } from 'react'
import {
  Avatar,
  Badge,
  Button,
  Card,
  Input,
  Modal,
  Pagination,
  Select,
  Spinner,
  Table,
} from 'ui-kit'

const PAGE_SIZE = 10

const genderOptions = [
  { value: 'all', label: 'Все полы' },
  { value: 'female', label: 'Женщины' },
  { value: 'male', label: 'Мужчины' },
]

function formatName(user) {
  return `${user.name.first} ${user.name.last}`
}

function formatDate(value) {
  if (!value) return ''
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return value
  return date.toLocaleDateString('ru-RU')
}

function mapUsers(results) {
  return (results || []).map((u, index) => ({
    id: u.login?.uuid || String(index + 1),
    num: index + 1,
    name: formatName(u),
    email: u.email,
    phone: u.phone || '',
    gender: u.gender || '',
    nat: u.nat || '',
    username: u.login?.username || '',
    age: u.dob?.age ?? '',
    dob: u.dob?.date || '',
    city: u.location?.city || '',
    country: u.location?.country || '',
    state: u.location?.state || '',
    street: u.location?.street
      ? `${u.location.street.name}, ${u.location.street.number}`
      : '',
    postcode: u.location?.postcode ? String(u.location.postcode) : '',
    picture: u.picture?.large || u.picture?.medium || '',
    thumbnail: u.picture?.thumbnail || u.picture?.medium || '',
  }))
}

const STORAGE_KEY = 'users'

function readCachedUsers() {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY)
    return raw ? JSON.parse(raw) : null
  } catch {
    return null
  }
}

function writeCachedUsers(users) {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(users))
  } catch {
    return
  }
}

let cachedUsers = null

async function loadUsers() {
  if (cachedUsers) {
    return cachedUsers
  }
  const stored = readCachedUsers()
  if (stored) {
    cachedUsers = stored
    return cachedUsers
  }
  const response = await fetch('https://randomuser.me/api/?results=100')
  const data = await response.json()
  cachedUsers = mapUsers(data.results)
  writeCachedUsers(cachedUsers)
  return cachedUsers
}

export default function App() {
  const [users, setUsers] = useState([])
  const [query, setQuery] = useState('')
  const [gender, setGender] = useState('all')
  const [country, setCountry] = useState('all')
  const [page, setPage] = useState(1)
  const [loading, setLoading] = useState(true)
  const [selected, setSelected] = useState(null)

  useEffect(() => {
    let cancelled = false
    loadUsers()
      .then((list) => {
        if (!cancelled) {
          setUsers(list)
          setLoading(false)
        }
      })
      .catch(() => {
        if (!cancelled) {
          setLoading(false)
        }
      })
    return () => {
      cancelled = true
    }
  }, [])

  const countryList = Array.from(new Set(users.map((u) => u.country).filter(Boolean))).sort((a, b) =>
    a.localeCompare(b),
  )
  const countryOptions = [{ value: 'all', label: 'Все страны' }, ...countryList.map((c) => ({ value: c, label: c }))]

  const q = query.trim().toLowerCase()
  const filtered = users.filter((u) => {
    const matchesQuery =
      !q ||
      u.name.toLowerCase().includes(q) ||
      u.email.toLowerCase().includes(q)
    const matchesGender = gender === 'all' || u.gender === gender
    const matchesCountry = country === 'all' || u.country === country
    return matchesQuery && matchesGender && matchesCountry
  })

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE))
  const currentPage = Math.min(page, totalPages)
  const pageItems = filtered.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE)

  const resetFilters = () => {
    setQuery('')
    setGender('all')
    setCountry('all')
    setPage(1)
  }


  const columns = [
    {
      key: 'name',
      title: 'Пользователь',
      render: (_, row) => (
        <div className="user-cell">
          <Avatar src={row.thumbnail} name={row.name} size="small" />
          <div className="user-cell__info">
            <span className="user-cell__name">{row.name}</span>
            <span className="user-cell__email">{row.email}</span>
          </div>
        </div>
      ),
    },
    { key: 'city', title: 'Город' },
    { key: 'country', title: 'Страна' },
    { key: 'phone', title: 'Телефон' },
    {
      key: 'gender',
      title: 'Пол',
      render: (value) => (
        <Badge variant={value === 'female' ? 'primary' : 'neutral'} size="small">
          {value === 'female' ? 'Жен.' : 'Муж.'}
        </Badge>
      ),
    },
    {
      key: 'actions',
      title: '',
      align: 'right',
      width: 120,
      render: (_, row) => (
        <Button variant="ghost" size="small" onClick={() => setSelected(row)}>
          Подробнее
        </Button>
      ),
    },
  ]
  
  return (
    <div className="page">
      <div className="page__container">
        <div className="page__header">
          <Badge variant="primary" size="normal">
            {filtered.length} из {users.length}
          </Badge>
        </div>

        <Card variant="default" padding="normal" className="panel">
          <div className="filters">
            <div className="filters__search">
              <Input
                type="text"
                placeholder="Поиск по имени или email"
                value={query}
                onChange={(e) => {
                  setQuery(e.target.value)
                  setPage(1)
                }}
                fullWidth
                size="normal"
                aria-label="Поиск"
              />
            </div>
            <div className="filters__controls">
              <Select
                options={genderOptions}
                value={gender}
                onChange={(e) => {
                  setGender(e.target.value)
                  setPage(1)
                }}
                size="normal"
                aria-label="Пол"
              />
              <Select
                options={countryOptions}
                value={country}
                onChange={(e) => {
                  setCountry(e.target.value)
                  setPage(1)
                }}
                size="normal"
                aria-label="Страна"
              />
              <Button variant="outline" size="normal" onClick={resetFilters}>
                Сбросить
              </Button>
            </div>
          </div>

          <div className="summary">
            <span className="summary__text">
              Показано {pageItems.length} из {filtered.length}
            </span>
            <span className="summary__text">
              Страница {currentPage} из {totalPages}
            </span>
          </div>

          {loading ? (
            <div className="loading-state">
              <Spinner size="normal" label="Загрузка пользователей" />
              <span className="loading-state__text">Загрузка пользователей...</span>
            </div>
          ) : (
            <>
              <Table
                columns={columns}
                data={pageItems}
                striped
                size="normal"
                emptyText="Пользователи не найдены"
              />
              <div className="pagination-row">
                <span className="pagination-row__hint">10 пользователей на страницу</span>
                <Pagination
                  page={currentPage}
                  totalPages={totalPages}
                  onChange={setPage}
                  size="normal"
                />
              </div>
            </>
          )}
        </Card>
      </div>

      <Modal
        open={Boolean(selected)}
        onClose={() => setSelected(null)}
        title={selected ? selected.name : ''}
        size="normal"
        footer={
          <Button variant="primary" size="normal" onClick={() => setSelected(null)}>
            Закрыть
          </Button>
        }
      >
        {selected && (
          <div className="user-details">
            <div className="user-details__hero">
              <Avatar src={selected.picture} name={selected.name} size="normal" />
              <div className="user-details__hero-info">
                <div className="user-details__name">{selected.name}</div>
                <div className="user-details__email">{selected.email}</div>
                <div className="user-details__badges">
                  <Badge variant={selected.gender === 'female' ? 'primary' : 'neutral'} size="small">
                    {selected.gender === 'female' ? 'Женщина' : 'Мужчина'}
                  </Badge>
                  <Badge variant="neutral" size="small">{selected.nat}</Badge>
                </div>
              </div>
            </div>

            <div className="user-details__grid">
              <div className="user-details__item">
                <span className="user-details__label">Имя пользователя</span>
                <span className="user-details__value">{selected.username}</span>
              </div>
              <div className="user-details__item">
                <span className="user-details__label">Телефон</span>
                <span className="user-details__value">{selected.phone}</span>
              </div>
              <div className="user-details__item">
                <span className="user-details__label">Возраст</span>
                <span className="user-details__value">
                  {selected.age} ({formatDate(selected.dob)})
                </span>
              </div>
              <div className="user-details__item">
                <span className="user-details__label">Страна</span>
                <span className="user-details__value">{selected.country}</span>
              </div>
              <div className="user-details__item">
                <span className="user-details__label">Город / штат</span>
                <span className="user-details__value">
                  {selected.city}{selected.state ? `, ${selected.state}` : ''}
                </span>
              </div>
              <div className="user-details__item">
                <span className="user-details__label">Адрес</span>
                <span className="user-details__value">
                  {selected.street}{selected.postcode ? `, ${selected.postcode}` : ''}
                </span>
              </div>
            </div>
          </div>
        )}
      </Modal>
    </div>
  )
}
