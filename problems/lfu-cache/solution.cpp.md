## Approach

Track each key's value and frequency. Group keys by frequency in ordered sets (using `list` for LRU within each frequency). Maintain `minFreq`. On get, bump frequency and move between groups. On put, evict the LRU key from the `minFreq` group when full, insert with frequency 1, and reset `minFreq`.

## Complexity Analysis

- **Time Complexity:** O(1) per get/put (amortized for hash operations).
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
    vector<int> runLfuCache(vector<string>& operations, vector<vector<int>>& args) {
        int capacity = args[0][0];
        unordered_map<int, int> vals, freqs;
        unordered_map<int, list<int>> groups; // freq -> keys in LRU order
        unordered_map<int, list<int>::iterator> pos; // key -> position in its group
        int minFreq = 0;
        vector<int> results;

        auto touch = [&](int key) {
            int f = freqs[key];
            groups[f].erase(pos[key]);
            if (f == minFreq && groups[f].empty()) minFreq++;
            freqs[key] = f + 1;
            groups[f + 1].push_back(key);
            pos[key] = prev(groups[f + 1].end());
        };

        for (int i = 1; i < (int)operations.size(); i++) {
            if (operations[i] == "get") {
                int key = args[i][0];
                if (!vals.contains(key)) {
                    results.push_back(-1);
                } else {
                    touch(key);
                    results.push_back(vals[key]);
                }
            } else { // put
                int key = args[i][0], value = args[i][1];
                if (capacity == 0) continue;
                if (vals.contains(key)) {
                    vals[key] = value;
                    touch(key);
                } else {
                    if ((int)vals.size() == capacity) {
                        int evict = groups[minFreq].front();
                        groups[minFreq].pop_front();
                        vals.erase(evict);
                        freqs.erase(evict);
                        pos.erase(evict);
                    }
                    vals[key] = value;
                    freqs[key] = 1;
                    groups[1].push_back(key);
                    pos[key] = prev(groups[1].end());
                    minFreq = 1;
                }
            }
        }
        return results;
    }
};
```

## Important Edge Cases

- Capacity 0 — all puts are no-ops.
- Tie in frequency — LRU element is evicted.
- Get bumps frequency, potentially changing minFreq.
