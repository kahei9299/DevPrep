## Approach

dp[i] = true if s[0..i-1] can be segmented into dictionary words. For each position i, check all j < i: if dp[j] is true and s[j..i-1] is in the dictionary, set dp[i] = true. Use an unordered_set for O(1) word lookups.

## Complexity Analysis

- **Time Complexity:** O(n² × m) where n = string length, m = max word length (for substring construction).
- **Space Complexity:** O(n + total dictionary size).

## C++20 Implementation

```cpp
#include <vector>
#include <string>
#include <unordered_set>
using namespace std;

class Solution {
public:
    bool wordBreak(string s, vector<string>& wordDict) {
        unordered_set<string> words(wordDict.begin(), wordDict.end());
        int n = s.size();
        vector<bool> dp(n + 1, false);
        dp[0] = true;
        for (int i = 1; i <= n; i++)
            for (int j = 0; j < i; j++)
                if (dp[j] && words.contains(s.substr(j, i - j))) {
                    dp[i] = true;
                    break;
                }
        return dp[n];
    }
};
```

## Important Edge Cases

- String that cannot be segmented: return false.
- Dictionary contains the entire string: single word, return true.
- Overlapping words (e.g. "leetcode" with "leet" and "code").
