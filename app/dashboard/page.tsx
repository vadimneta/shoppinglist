'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/utils/supabase/client'
import { LogOut, Plus, Trash2, Check } from 'lucide-react'

// Restore logs from sessionStorage
const restoreLogs = () => {
  if (typeof window === 'undefined') return
  const savedLogs = sessionStorage.getItem('console_logs')
  if (savedLogs) {
    console.log('%c═══════════════════════════════════════════════════════', 'color: #4CAF50; font-weight: bold')
    console.log('%c[PREVIOUS LOGS RESTORED]', 'color: #4CAF50; font-weight: bold')
    console.log('%c═══════════════════════════════════════════════════════', 'color: #4CAF50; font-weight: bold')
    const lines = savedLogs.split('\n').filter(l => l.trim())
    lines.forEach(line => {
      if (line.startsWith('[ERROR]')) {
        console.error(line.replace('[ERROR] ', ''))
      } else if (line.startsWith('[WARN]')) {
        console.warn(line.replace('[WARN] ', ''))
      } else {
        console.log(line.replace('[LOG] ', ''))
      }
    })
    console.log('%c═══════════════════════════════════════════════════════', 'color: #4CAF50; font-weight: bold')
    console.log('%c[END OF PREVIOUS LOGS]', 'color: #4CAF50; font-weight: bold')
    console.log('%c═══════════════════════════════════════════════════════', 'color: #4CAF50; font-weight: bold')
  }
}

interface ShoppingListItem {
  id: string
  item_id: string
  checked: boolean
  items: {
    id: string
    name: string
  }
}

interface Item {
  id: string
  name: string
}

export default function DashboardPage() {
  const router = useRouter()
  const [items, setItems] = useState<ShoppingListItem[]>([])
  const [allItems, setAllItems] = useState<Item[]>([])
  const [newItemName, setNewItemName] = useState('')
  const [loading, setLoading] = useState(true)
  const [user, setUser] = useState<any>(null)

  useEffect(() => {
    // Restore logs from previous page (login)
    restoreLogs()
    
    const loadUserAndItems = async () => {
      const supabase = createClient()
      const { data: { user } } = await supabase.auth.getUser()
      
      if (!user) {
        router.push('/auth/login')
        return
      }

      setUser(user)
      await Promise.all([
        loadShoppingList(user.id),
        loadAllItems()
      ])
    }

    loadUserAndItems()
  }, [router])

  const loadAllItems = async () => {
    const supabase = createClient()
    const { data, error } = await supabase
      .from('items')
      .select('id, name')
      .order('name', { ascending: true })

    if (error) {
      console.error('Error loading all items:', error)
    } else {
      setAllItems(data || [])
    }
  }

  const loadShoppingList = async (userId: string) => {
    const supabase = createClient()
    const { data, error } = await supabase
      .from('shopping_list')
      .select(`
        id,
        item_id,
        checked,
        items (
          id,
          name
        )
      `)
      .eq('user_id', userId)
      .order('created_at', { ascending: true })

    if (error) {
      console.error('Error loading shopping list:', error)
    } else {
      setItems(data || [])
    }
    setLoading(false)
  }

  const handleSignOut = async () => {
    const supabase = createClient()
    await supabase.auth.signOut()
    router.push('/auth/login')
    router.refresh()
  }

  const handleAddItem = async () => {
    if (!newItemName.trim() || !user) return

    const supabase = createClient()

    // First, find or create the item in the master Items table
    let { data: item, error: itemError } = await supabase
      .from('items')
      .select('id')
      .eq('name', newItemName.trim())
      .single()

    if (itemError && itemError.code === 'PGRST116') {
      // Item doesn't exist, create it
      const { data: newItem, error: createError } = await supabase
        .from('items')
        .insert({ name: newItemName.trim() })
        .select('id')
        .single()

      if (createError) {
        console.error('Error creating item:', createError)
        return
      }
      item = newItem
    } else if (itemError) {
      console.error('Error finding item:', itemError)
      return
    }

    // Add to shopping list
    const { error: listError } = await supabase
      .from('shopping_list')
      .insert({
        user_id: user.id,
        item_id: item.id,
        checked: false,
      })

    if (listError) {
      console.error('Error adding to shopping list:', listError)
    } else {
      setNewItemName('')
      await Promise.all([
        loadShoppingList(user.id),
        loadAllItems()
      ])
    }
  }

  const handleToggleCheck = async (listItemId: string, currentChecked: boolean) => {
    if (!user) return

    const supabase = createClient()
    const { error } = await supabase
      .from('shopping_list')
      .update({ checked: !currentChecked })
      .eq('id', listItemId)

    if (error) {
      console.error('Error updating item:', error)
    } else {
      await loadShoppingList(user.id)
    }
  }

  const handleDeleteItem = async (listItemId: string) => {
    if (!user) return

    const supabase = createClient()
    const { error } = await supabase
      .from('shopping_list')
      .delete()
      .eq('id', listItemId)

    if (error) {
      console.error('Error deleting item:', error)
    } else {
      await Promise.all([
        loadShoppingList(user.id),
        loadAllItems()
      ])
    }
  }

  const handleToggleItemInShoppingList = async (itemId: string, isInShoppingList: boolean) => {
    if (!user) return

    const supabase = createClient()

    if (isInShoppingList) {
      // Remove from shopping list
      const shoppingListItem = items.find(item => item.item_id === itemId)
      if (shoppingListItem) {
        const { error } = await supabase
          .from('shopping_list')
          .delete()
          .eq('id', shoppingListItem.id)

        if (error) {
          console.error('Error removing item from shopping list:', error)
        } else {
          await loadShoppingList(user.id)
        }
      }
    } else {
      // Add to shopping list
      const { error } = await supabase
        .from('shopping_list')
        .insert({
          user_id: user.id,
          item_id: itemId,
          checked: false,
        })

      if (error) {
        console.error('Error adding item to shopping list:', error)
      } else {
        await loadShoppingList(user.id)
      }
    }
  }

  const isItemInShoppingList = (itemId: string): boolean => {
    return items.some(item => item.item_id === itemId)
  }

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-lg text-gray-600 dark:text-gray-400">Loading...</div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 dark:from-gray-900 dark:to-gray-800">
      <div className="max-w-4xl mx-auto px-4 py-8">
        {/* Header */}
        <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-lg p-6 mb-6">
          <div className="flex justify-between items-center">
            <div>
              <h1 className="text-3xl font-bold text-gray-900 dark:text-white mb-2">
                Weekly Shopping List
              </h1>
              <p className="text-gray-600 dark:text-gray-400">
                {user?.email}
              </p>
            </div>
            <button
              onClick={handleSignOut}
              className="flex items-center gap-2 px-4 py-2 text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg transition"
            >
              <LogOut className="w-5 h-5" />
              Sign Out
            </button>
          </div>
        </div>

        {/* Add Item Form */}
        <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-lg p-6 mb-6">
          <div className="flex gap-4">
            <input
              type="text"
              value={newItemName}
              onChange={(e) => setNewItemName(e.target.value)}
              onKeyPress={(e) => e.key === 'Enter' && handleAddItem()}
              placeholder="Add an item to your shopping list..."
              className="flex-1 px-4 py-3 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent dark:bg-gray-700 dark:text-white outline-none transition"
            />
            <button
              onClick={handleAddItem}
              className="px-6 py-3 bg-indigo-600 hover:bg-indigo-700 text-white font-semibold rounded-lg transition duration-200 flex items-center gap-2"
            >
              <Plus className="w-5 h-5" />
              Add
            </button>
          </div>
        </div>

        {/* All Items List */}
        <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-lg p-6 mb-6">
          <h2 className="text-xl font-semibold text-gray-900 dark:text-white mb-4">
            All Items ({allItems.length})
          </h2>
          <p className="text-sm text-gray-600 dark:text-gray-400 mb-4">
            Select items to add them to your shopping list
          </p>

          {allItems.length === 0 ? (
            <div className="text-center py-12 text-gray-500 dark:text-gray-400">
              <p>No items available.</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
              {allItems.map((item) => {
                const inShoppingList = isItemInShoppingList(item.id)
                return (
                  <div
                    key={item.id}
                    className={`flex items-center gap-3 p-3 rounded-lg border transition cursor-pointer ${
                      inShoppingList
                        ? 'bg-indigo-50 dark:bg-indigo-900/20 border-indigo-300 dark:border-indigo-700'
                        : 'bg-white dark:bg-gray-800 border-gray-200 dark:border-gray-700 hover:border-indigo-300 dark:hover:border-indigo-600'
                    }`}
                    onClick={() => handleToggleItemInShoppingList(item.id, inShoppingList)}
                  >
                    <div
                      className={`flex-shrink-0 w-5 h-5 rounded border-2 flex items-center justify-center transition ${
                        inShoppingList
                          ? 'bg-indigo-600 border-indigo-600'
                          : 'border-gray-300 dark:border-gray-600'
                      }`}
                    >
                      {inShoppingList && <Check className="w-3 h-3 text-white" />}
                    </div>
                    <span
                      className={`flex-1 text-sm ${
                        inShoppingList
                          ? 'text-indigo-900 dark:text-indigo-200 font-medium'
                          : 'text-gray-900 dark:text-white'
                      }`}
                    >
                      {item.name}
                    </span>
                  </div>
                )
              })}
            </div>
          )}
        </div>

        {/* Shopping List */}
        <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-lg p-6">
          <h2 className="text-xl font-semibold text-gray-900 dark:text-white mb-4">
            Your Items ({items.length})
          </h2>

          {items.length === 0 ? (
            <div className="text-center py-12 text-gray-500 dark:text-gray-400">
              <p>Your shopping list is empty.</p>
              <p className="text-sm mt-2">Add items above to get started!</p>
            </div>
          ) : (
            <div className="space-y-2">
              {items.map((item) => (
                <div
                  key={item.id}
                  className={`flex items-center gap-4 p-4 rounded-lg border transition ${
                    item.checked
                      ? 'bg-gray-50 dark:bg-gray-700/50 border-gray-200 dark:border-gray-600'
                      : 'bg-white dark:bg-gray-800 border-gray-200 dark:border-gray-700'
                  }`}
                >
                  <button
                    onClick={() => handleToggleCheck(item.id, item.checked)}
                    className={`flex-shrink-0 w-6 h-6 rounded border-2 flex items-center justify-center transition ${
                      item.checked
                        ? 'bg-indigo-600 border-indigo-600'
                        : 'border-gray-300 dark:border-gray-600 hover:border-indigo-500'
                    }`}
                  >
                    {item.checked && <Check className="w-4 h-4 text-white" />}
                  </button>
                  <span
                    className={`flex-1 ${
                      item.checked
                        ? 'line-through text-gray-500 dark:text-gray-400'
                        : 'text-gray-900 dark:text-white'
                    }`}
                  >
                    {item.items?.name || 'Unknown item'}
                  </span>
                  <button
                    onClick={() => handleDeleteItem(item.id)}
                    className="flex-shrink-0 p-2 text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-lg transition"
                  >
                    <Trash2 className="w-5 h-5" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

