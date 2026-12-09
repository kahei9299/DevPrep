## Approach

Store tweets in a chronological list and maintain a followee set per user. For `getNewsFeed`, scan tweets from newest to oldest, collecting tweets from the user or their followees until 10 entries are found. The Cojudge wrapper dispatches string operations to the appropriate methods.

## Complexity Analysis

- **Time Complexity:** O(Q × T) worst case, where Q is the number of operations and T is the total tweets.
- **Space Complexity:** O(T + F + Q), where F is the total follow relationships.

## C++20 Implementation

```cpp
#include <string>
#include <vector>
#include <unordered_map>
#include <unordered_set>
using namespace std;

class Solution {
public:
    vector<vector<int>> runTwitter(vector<string>& operations, vector<vector<int>>& args) {
        vector<pair<int, int>> tweets; // {userId, tweetId}
        unordered_map<int, unordered_set<int>> following;
        vector<vector<int>> feeds;

        for (int i = 0; i < (int)operations.size(); i++) {
            const auto& op = operations[i];
            const auto& vals = args[i];
            if (op == "postTweet") {
                tweets.push_back({vals[0], vals[1]});
            } else if (op == "follow") {
                following[vals[0]].insert(vals[1]);
            } else if (op == "unfollow") {
                following[vals[0]].erase(vals[1]);
            } else if (op == "getNewsFeed") {
                int userId = vals[0];
                auto& followees = following[userId];
                vector<int> feed;
                for (int j = (int)tweets.size() - 1; j >= 0 && (int)feed.size() < 10; j--) {
                    auto [author, tid] = tweets[j];
                    if (author == userId || followees.contains(author)) {
                        feed.push_back(tid);
                    }
                }
                feeds.push_back(feed);
            }
        }
        return feeds;
    }
};
```

## Important Edge Cases

- `getNewsFeed` for a user with no tweets or followees → empty feed.
- Unfollow then getNewsFeed → unfollowed user's tweets no longer appear.
- Self-tweets always appear in the user's own feed.
