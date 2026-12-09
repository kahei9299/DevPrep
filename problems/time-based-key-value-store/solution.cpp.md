## Approach

Replay operations sequentially. For `set`, append (timestamp, value) to the key's list. For `get`, binary search the key's list for the largest timestamp ≤ the query timestamp and return its value.

## Complexity Analysis

- **Time Complexity:** O(S + G log S) where S is the number of sets and G is the number of gets.
- **Space Complexity:** O(S) for stored history.

## C++20 Implementation

```cpp
#include <string>
#include <vector>
#include <unordered_map>
using namespace std;

class Solution {
public:
    vector<string> runTimeMap(vector<string>& operations, vector<string>& keys, vector<string>& values, vector<int>& timestamps) {
        unordered_map<string, vector<pair<int, string>>> store;
        vector<string> result;
        for (int i = 0; i < (int)operations.size(); i++) {
            if (operations[i] == "set") {
                store[keys[i]].push_back({timestamps[i], values[i]});
            } else {
                auto it = store.find(keys[i]);
                if (it == store.end()) {
                    result.push_back("");
                    continue;
                }
                auto& vec = it->second;
                int lo = 0, hi = (int)vec.size() - 1, best = -1;
                while (lo <= hi) {
                    int mid = lo + (hi - lo) / 2;
                    if (vec[mid].first <= timestamps[i]) {
                        best = mid;
                        lo = mid + 1;
                    } else {
                        hi = mid - 1;
                    }
                }
                result.push_back(best >= 0 ? vec[best].second : "");
            }
        }
        return result;
    }
};
```

## Important Edge Cases

- Get before any set for a key — returns empty string.
- Get with timestamp before the first set — returns empty string.
- Multiple sets at different timestamps for the same key.
