## Approach

Use a hash map for O(1) key lookup and a doubly-linked list (via `std::list`) for LRU ordering. On get, move the accessed key to the back (most recent). On put, update or insert at the back; if over capacity, evict the front (least recent). Only get operations produce output.

## Complexity Analysis

- **Time Complexity:** O(1) per operation (amortized for hash map).
- **Space Complexity:** O(capacity).

## C++20 Implementation

```cpp
#include <string>
#include <vector>
#include <unordered_map>
#include <list>
using namespace std;

class Solution {
public:
    vector<int> runLruCache(vector<string>& operations, vector<vector<int>>& args) {
        int capacity = args[0][0];
        list<pair<int, int>> lru; // front = least recent
        unordered_map<int, list<pair<int, int>>::iterator> cache;
        vector<int> results;

        for (int i = 1; i < (int)operations.size(); i++) {
            if (operations[i] == "get") {
                int key = args[i][0];
                auto it = cache.find(key);
                if (it == cache.end()) {
                    results.push_back(-1);
                } else {
                    lru.splice(lru.end(), lru, it->second);
                    results.push_back(it->second->second);
                }
            } else { // put
                int key = args[i][0], value = args[i][1];
                auto it = cache.find(key);
                if (it != cache.end()) {
                    it->second->second = value;
                    lru.splice(lru.end(), lru, it->second);
                } else {
                    if ((int)cache.size() == capacity) {
                        cache.erase(lru.front().first);
                        lru.pop_front();
                    }
                    lru.push_back({key, value});
                    cache[key] = prev(lru.end());
                }
            }
        }
        return results;
    }
};
```

## Important Edge Cases

- Get on non-existent key — returns -1.
- Put that updates an existing key — no eviction.
- Capacity of 1 — every new key evicts the previous.
