    // Bake depth, shade and uneven blinds into the existing facade atlas.
    // Stable bay hashes keep the original random lighting sequence intact.
    const shade=ih(b,f,seed+43), side=ih(b,f,seed+57)>.5;
    ag.save();
    ag.beginPath();ag.rect(X,Y,ww,wh);ag.clip();
    ag.fillStyle='rgba(121,149,164,'+(.09+shade*.23)+')';
    ag.fillRect(X,Y,ww,wh);
    ag.fillStyle='rgba(6,12,19,.49)';
    ag.fillRect(X,Y,ww,wh*.09);
    ag.fillRect(side?X:X+ww*.92,Y,ww*.08,wh);
    ag.fillStyle='rgba(13,20,25,.54)';
    ag.fillRect(X,Y+wh*.8,ww,wh*.2);
    if(shade>.58){
      const drop=wh*(.15+.42*ih(b,f,seed+81));
      ag.fillStyle='rgba(186,175,149,.46)';
      ag.fillRect(X,Y,ww,drop);
      ag.fillStyle='rgba(35,34,32,.34)';
      for(let j=3;j<drop;j+=4)ag.fillRect(X,Y+j,ww,1);
    }
    ag.restore();