## Approach

Build a character-to-rank mapping from the alien order. Then check each adjacent pair of words: find the first differing character and verify it follows the alien order. If one word is a prefix of the next, the shorter one must come first.

## Complexity Analysis

- **Time Complexity:** O(total characters across all words).
- **Space Complexity:** O(1) — 26-entry mapping.

## C++20 Implementation

```cpp
#include <vector>
#include <string>
using namespace std;

class Solution {
public:
    bool isAlienSorted(vector<string>& words, string order) {
        int rank[26];
        for (int i = 0; i < 26; i++) rank[order[i] - 'a'] = i;
        for (int i = 0; i + 1 < (int)words.size(); i++) {
            const auto& a = words[i];
            const auto& b = words[i + 1];
            bool found = false;
            for (int j = 0; j < (int)min(a.size(), b.size()); j++) {
                if (a[j] != b[j]) {
                    if (rank[a[j] - 'a'] > rank[b[j] - 'a']) return false;
                    found = true;
                    break;
                }
            }
            if (!found && a.size() > b.size()) return false;
        }
        return true;
    }
};
```

## Important Edge Cases

- One word is a prefix of the next → valid only if the prefix comes first.
- All words identical → sorted.
- Two words differ at the first character.
