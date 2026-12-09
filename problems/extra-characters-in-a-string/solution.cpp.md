## Approach

DP where `dp[i]` is the minimum extra characters in `s[0..i-1]`. For each position, either skip the character (dp[i] = dp[i-1] + 1) or try every dictionary word ending at position i and take the best dp[i - len(word)].

## Complexity Analysis

- **Time Complexity:** O(n² + m × k), where n is the string length, m is dictionary size, k is average word length.
- **Space Complexity:** O(n + total dictionary characters) with a hash set.

## C++20 Implementation

```cpp
#include <vector>
#include <string>
#include <unordered_set>
using namespace std;

class Solution {
public:
    int minExtraChar(string s, vector<string>& dictionary) {
        unordered_set<string> dict(dictionary.begin(), dictionary.end());
        int n = s.size();
        vector<int> dp(n + 1, 0);
        for (int i = 1; i <= n; i++) {
            dp[i] = dp[i - 1] + 1; // skip s[i-1]
            for (int j = 0; j < i; j++) {
                if (dict.contains(s.substr(j, i - j))) {
                    dp[i] = min(dp[i], dp[j]);
                }
            }
        }
        return dp[n];
    }
};
```

## Important Edge Cases

- Entire string is one dictionary word → 0 extra characters.
- No dictionary words match → answer equals string length.
- Overlapping dictionary words → DP picks the optimal partition.
