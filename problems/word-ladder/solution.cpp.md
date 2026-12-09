## Approach

BFS from beginWord. Each level represents one transformation. For each word, try changing each character to a-z and check if the result is in the word list. Use an unordered_set for O(1) lookups and remove visited words to avoid revisiting.

## Complexity Analysis

- **Time Complexity:** O(n × m × 26) where n = wordList size, m = word length.
- **Space Complexity:** O(n × m) for the set.

## C++20 Implementation

```cpp
#include <string>
#include <vector>
#include <unordered_set>
#include <queue>
using namespace std;

class Solution {
public:
    int ladderLength(string beginWord, string endWord, vector<string>& wordList) {
        unordered_set<string> words(wordList.begin(), wordList.end());
        if (!words.contains(endWord)) return 0;
        queue<string> q;
        q.push(beginWord);
        words.erase(beginWord);
        int steps = 1;
        while (!q.empty()) {
            int sz = q.size();
            while (sz--) {
                string cur = q.front(); q.pop();
                if (cur == endWord) return steps;
                for (int i = 0; i < (int)cur.size(); i++) {
                    char orig = cur[i];
                    for (char c = 'a'; c <= 'z'; c++) {
                        cur[i] = c;
                        if (words.contains(cur)) {
                            words.erase(cur);
                            q.push(cur);
                        }
                    }
                    cur[i] = orig;
                }
            }
            steps++;
        }
        return 0;
    }
};
```

## Important Edge Cases

- endWord not in wordList — return 0.
- beginWord equals endWord — return 1 (or 0 depending on problem definition; here the path length includes both endpoints).
- No transformation sequence exists — return 0.
