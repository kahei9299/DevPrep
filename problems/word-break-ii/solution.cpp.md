## Approach

Backtracking with memoization: try every dictionary word as a prefix at the current position. If it matches, recurse on the remainder. Collect all valid sentences. Use a hash set for O(1) word lookup.

## Complexity Analysis

- **Time Complexity:** O(2^n × n) worst case — exponential number of decompositions.
- **Space Complexity:** O(2^n × n) for storing all results.

## C++20 Implementation

```cpp
#include <vector>
#include <string>
#include <unordered_set>
using namespace std;

class Solution {
public:
    vector<string> wordBreak(string s, vector<string>& wordDict) {
        unordered_set<string> dict(wordDict.begin(), wordDict.end());
        vector<string> result;
        vector<string> cur;
        int n = s.size();
        auto bt = [&](auto&& self, int start) -> void {
            if (start == n) {
                string sentence;
                for (int i = 0; i < (int)cur.size(); i++) {
                    if (i) sentence += ' ';
                    sentence += cur[i];
                }
                result.push_back(sentence);
                return;
            }
            for (int end = start + 1; end <= n; end++) {
                string word = s.substr(start, end - start);
                if (dict.contains(word)) {
                    cur.push_back(word);
                    self(self, end);
                    cur.pop_back();
                }
            }
        };
        bt(bt, 0);
        return result;
    }
};
```

## Important Edge Cases

- No valid decomposition → empty result.
- Entire string is one dictionary word → one sentence.
- Overlapping words creating multiple valid splits.
