## Approach

Build a trie from all words. DFS from every cell on the board, following trie edges. When a trie node marks end-of-word, add it to results and clear the flag to avoid duplicates. Prune empty trie branches for efficiency.

## Complexity Analysis

- **Time Complexity:** O(m × n × 4^L + W × L), where L is max word length, W is number of words.
- **Space Complexity:** O(W × L) for the trie.

## C++20 Implementation

```cpp
#include <vector>
#include <string>
using namespace std;

class Solution {
    struct TrieNode {
        TrieNode* children[26] = {};
        string* word = nullptr;
        ~TrieNode() { for (auto* c : children) delete c; }
    };

    int childCount(TrieNode* node) {
        int cnt = 0;
        for (auto* c : node->children) cnt += (c != nullptr);
        return cnt;
    }

public:
    vector<string> findWords(vector<vector<char>>& board, vector<string>& words) {
        if (board.empty() || board[0].empty()) return {};
        TrieNode root;
        for (auto& w : words) {
            auto* node = &root;
            for (char c : w) {
                int i = c - 'a';
                if (!node->children[i]) node->children[i] = new TrieNode();
                node = node->children[i];
            }
            node->word = &w;
        }
        int m = board.size(), n = board[0].size();
        vector<string> result;
        auto dfs = [&](auto&& self, int r, int c, TrieNode* node) -> void {
            if (r < 0 || r >= m || c < 0 || c >= n || board[r][c] == '#') return;
            char ch = board[r][c];
            auto* next = node->children[ch - 'a'];
            if (!next) return;
            if (next->word) {
                result.push_back(*next->word);
                next->word = nullptr;
            }
            board[r][c] = '#';
            self(self, r + 1, c, next);
            self(self, r - 1, c, next);
            self(self, r, c + 1, next);
            self(self, r, c - 1, next);
            board[r][c] = ch;
            // Prune: if next has no children and no word, remove it
            if (!next->word && childCount(next) == 0) {
                delete next;
                node->children[ch - 'a'] = nullptr;
            }
        };
        for (int i = 0; i < m; i++)
            for (int j = 0; j < n; j++)
                dfs(dfs, i, j, &root);
        // root's destructor cleans up remaining trie nodes
        return result;
    }
};
```

## Important Edge Cases

- Empty board → return immediately.
- Words sharing prefixes → trie naturally handles shared paths.
- Same word found from multiple starting cells → only add once (clear word pointer).
- Board smaller than the shortest word → no matches.
