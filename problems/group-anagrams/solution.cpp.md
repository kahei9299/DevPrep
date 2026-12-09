## Approach

Group strings by their sorted form. All anagrams produce the same sorted key. Use a hash map from sorted key to list of original strings.

## Complexity Analysis

- **Time Complexity:** O(n · k log k) where k is the max string length
- **Space Complexity:** O(n · k)

## C++20 Implementation

```cpp
#include <vector>
#include <string>
#include <unordered_map>
#include <algorithm>
using namespace std;

class Solution {
public:
    vector<vector<string>> groupAnagrams(vector<string>& strs) {
        unordered_map<string, vector<string>> groups;
        for (auto& s : strs) {
            string key = s;
            ranges::sort(key);
            groups[key].push_back(s);
        }
        vector<vector<string>> result;
        result.reserve(groups.size());
        for (auto& [_, group] : groups) {
            result.push_back(move(group));
        }
        return result;
    }
};
```

## Important Edge Cases

- Empty strings: all group together with key ""
- Single character strings: grouped by character
- All identical strings: single group
